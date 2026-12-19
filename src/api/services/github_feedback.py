"""LOG-FEAT-10: turn a bug or suggestion into a GitHub issue."""

from __future__ import annotations

import base64
import json
import mimetypes
import os
import urllib.error
import urllib.parse
import urllib.request
import re
from typing import Any, Callable, List, Literal, Optional, Tuple

from services.feedback_attachments import append_images_to_issue_body

GITHUB_API = "https://api.github.com"
DEFAULT_REPO = "cmessoftware/chessinsightai"
DEFAULT_ATTACHMENTS_BRANCH = "feedback-attachments"

KINDS = {
    "bug": ("Bug", "bug"),
    "suggestion": ("Sugerencia", "enhancement"),
}

FeedbackWorkflowStatus = Literal[
    "backlog",
    "todo",
    "in_progress",
    "in_review",
    "done",
    "not_planned",
    "duplicate",
]

WORKFLOW_STATUSES: dict[str, dict[str, Any]] = {
    "backlog": {"label": "estado:backlog", "state": "open", "label_color": "c2e0c6"},
    "todo": {"label": "estado:por-hacer", "state": "open", "label_color": "0e8a16"},
    "in_progress": {"label": "estado:en-curso", "state": "open", "label_color": "1d76db"},
    "in_review": {"label": "estado:en-revision", "state": "open", "label_color": "fbca04"},
    "done": {"label": "estado:finalizado", "state": "closed", "state_reason": "completed", "label_color": "8250df"},
    "not_planned": {
        "label": "estado:no-planeado",
        "state": "closed",
        "state_reason": "not_planned",
        "label_color": "d4d4d4",
    },
    "duplicate": {
        "label": "estado:duplicado",
        "state": "closed",
        "state_reason": "not_planned",
        "label_color": "cfd3d7",
    },
}

WORKFLOW_LABEL_NAMES = {cfg["label"].lower() for cfg in WORKFLOW_STATUSES.values()}
WORKFLOW_LABEL_NAMES.add("duplicate")

WORKFLOW_STATUS_LABELS_ES = {
    "backlog": "Backlog",
    "todo": "Por hacer",
    "in_progress": "En curso",
    "in_review": "En revisión",
    "done": "Finalizado",
    "not_planned": "No planeado",
    "duplicate": "Duplicado",
}


class FeedbackError(Exception):
    """The report cannot be sent."""


ISSUE_USER_RE = re.compile(r"\*\*Usuario:\*\*\s*(\S+)", re.IGNORECASE)


def parse_issue_username(body: str | None) -> str | None:
    if not body:
        return None
    match = ISSUE_USER_RE.search(body)
    if not match:
        return None
    return match.group(1).strip()


def is_chessdash_feedback_issue(issue: dict) -> bool:
    """Issue created from Comentarios (body with **Usuario:**)."""
    if not _issue_is_feedback_item(issue):
        return False
    return parse_issue_username(issue.get("body") or "") is not None


def _github_api_json(
    method: str,
    path: str,
    token: str,
    *,
    body: dict | None = None,
    query: dict | None = None,
    timeout: float = 25,
) -> Any:
    url = f"{GITHUB_API}{path}"
    if query:
        url = f"{url}?{urllib.parse.urlencode(query)}"
    data = None
    headers = _github_headers(token, content_type="application/json" if body is not None else None)
    if body is not None:
        data = json.dumps(body).encode("utf-8")
    request = urllib.request.Request(url, data=data, headers=headers, method=method.upper())
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read().decode("utf-8")
            if not raw:
                return {}
            return json.loads(raw)
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise FeedbackError(detail or f"GitHub respondió {exc.code}") from exc
    except urllib.error.URLError as exc:
        raise FeedbackError("No se pudo contactar a GitHub.") from exc


def _issue_is_feedback_item(issue: dict) -> bool:
    return issue.get("pull_request") is None and isinstance(issue.get("number"), int)


def _issue_label_names(issue: dict) -> set[str]:
    names: set[str] = set()
    for item in issue.get("labels") or []:
        if isinstance(item, dict) and item.get("name"):
            names.add(str(item["name"]).strip().lower())
        elif isinstance(item, str):
            names.add(item.strip().lower())
    return names


def infer_feedback_workflow_status(issue: dict) -> FeedbackWorkflowStatus:
    labels = _issue_label_names(issue)
    for key, cfg in WORKFLOW_STATUSES.items():
        if cfg["label"].lower() in labels:
            return key  # type: ignore[return-value]
    if "duplicate" in labels or "duplicado" in labels:
        return "duplicate"
    state = (issue.get("state") or "open").lower()
    if state == "closed":
        reason = (issue.get("state_reason") or "").lower()
        if reason == "not_planned":
            return "not_planned"
        return "done"
    return "todo"


def serialize_issue_summary(issue: dict) -> dict:
    body = issue.get("body") or ""
    workflow_status = infer_feedback_workflow_status(issue)
    return {
        "number": issue.get("number"),
        "title": issue.get("title") or "",
        "state": issue.get("state") or "open",
        "workflow_status": workflow_status,
        "workflow_label": WORKFLOW_STATUS_LABELS_ES.get(workflow_status, workflow_status),
        "reporter": parse_issue_username(body),
        "created_at": issue.get("created_at"),
        "updated_at": issue.get("updated_at"),
    }


def serialize_comment(comment: dict) -> dict:
    user = comment.get("user") or {}
    return {
        "id": comment.get("id"),
        "author": user.get("login") or "usuario",
        "body": comment.get("body") or "",
        "created_at": comment.get("created_at"),
    }


def list_feedback_issues(
    *,
    repo: str,
    token: str,
    page: int = 1,
    per_page: int = 30,
    reporter: str | None = None,
    max_scan_pages: int = 10,
    fetcher: Callable[..., list] | None = None,
) -> dict:
    """ChessDash feedback issues (body with **Usuario:**), newest activity first.

    FEAT-128: ``reporter`` keeps only that user's reports. The scan walks later
    GitHub pages so a busy team list does not hide them on the first page.
    """
    page = max(1, page)
    per_page = min(max(1, per_page), 100)
    want = (reporter or "").strip().casefold()
    get_page = fetcher or (
        lambda r, t, p, pp: _github_api_json(
            "GET",
            f"/repos/{r}/issues",
            t,
            query={"state": "all", "per_page": pp, "page": p, "sort": "updated", "direction": "desc"},
        )
    )

    def take(raw: list) -> list[dict]:
        found: list[dict] = []
        for item in raw:
            if not is_chessdash_feedback_issue(item):
                continue
            summary = serialize_issue_summary(item)
            if want and (summary.get("reporter") or "").casefold() != want:
                continue
            found.append(summary)
        return found

    if not want:
        raw = get_page(repo, token, page, per_page)
        if not isinstance(raw, list):
            raise FeedbackError("Respuesta inesperada al listar reportes.")
        return {
            "items": take(raw),
            "page": page,
            "per_page": per_page,
            "has_more": len(raw) >= per_page,
        }

    collected: list[dict] = []
    scan_page = page
    scanned = 0
    last_full = False
    while scanned < max(1, max_scan_pages) and len(collected) < per_page:
        raw = get_page(repo, token, scan_page, per_page)
        scanned += 1
        if not isinstance(raw, list):
            raise FeedbackError("Respuesta inesperada al listar reportes.")
        last_full = len(raw) >= per_page
        for summary in take(raw):
            collected.append(summary)
            if len(collected) >= per_page:
                break
        if not last_full:
            break
        scan_page += 1
    has_more = last_full and (len(collected) >= per_page or scanned >= max(1, max_scan_pages))
    return {
        "items": collected[:per_page],
        "page": page,
        "per_page": per_page,
        "has_more": has_more,
    }


def get_feedback_issue(repo: str, token: str, number: int) -> dict:
    return _github_api_json("GET", f"/repos/{repo}/issues/{number}", token)


def _ensure_feedback_workflow_label(repo: str, token: str, label: str, color: str) -> None:
    encoded = urllib.parse.quote(label)
    try:
        _github_api_json("GET", f"/repos/{repo}/labels/{encoded}", token)
        return
    except FeedbackError:
        pass
    try:
        _github_api_json(
            "POST",
            f"/repos/{repo}/labels",
            token,
            body={"name": label, "color": color.lstrip("#"), "description": "Flujo Comentarios (ChessDash)"},
        )
    except FeedbackError as exc:
        if "already exists" not in str(exc).lower():
            raise


def update_feedback_issue_state(
    repo: str,
    token: str,
    number: int,
    state: str,
    *,
    patcher: Callable[..., dict] | None = None,
) -> dict:
    normalized = (state or "").strip().lower()
    if normalized not in ("open", "closed"):
        raise FeedbackError("El estado debe ser open o closed.")
    send = patcher or (
        lambda r, t, n, s: _github_api_json("PATCH", f"/repos/{r}/issues/{n}", t, body={"state": s})
    )
    updated = send(repo, token, number, normalized)
    return serialize_issue_summary(updated)


def update_feedback_issue_workflow(
    repo: str,
    token: str,
    number: int,
    status: str,
    *,
    fetcher: Callable[..., dict] | None = None,
    patcher: Callable[..., dict] | None = None,
    label_ensurer: Callable[..., None] | None = None,
) -> dict:
    key = (status or "").strip().lower()
    if key not in WORKFLOW_STATUSES:
        raise FeedbackError("Estado de flujo no válido.")
    cfg = WORKFLOW_STATUSES[key]
    get_issue = fetcher or (lambda r, t, n: _github_api_json("GET", f"/repos/{r}/issues/{n}", t))
    raw = get_issue(repo, token, number)
    preserved: list[str] = []
    for item in raw.get("labels") or []:
        if not isinstance(item, dict):
            continue
        name = (item.get("name") or "").strip()
        if not name:
            continue
        lower = name.lower()
        if lower in WORKFLOW_LABEL_NAMES or lower in {"duplicate", "duplicado"}:
            continue
        preserved.append(name)
    new_labels = preserved + [cfg["label"]]
    ensure = label_ensurer or _ensure_feedback_workflow_label
    ensure(repo, token, cfg["label"], cfg.get("label_color") or "ededed")
    payload: dict[str, Any] = {"labels": new_labels, "state": cfg["state"]}
    if cfg["state"] == "closed" and cfg.get("state_reason"):
        payload["state_reason"] = cfg["state_reason"]
    elif cfg["state"] == "open" and (raw.get("state") or "").lower() == "closed":
        payload["state_reason"] = "reopened"
    send = patcher or (lambda r, t, n, body: _github_api_json("PATCH", f"/repos/{r}/issues/{n}", t, body=body))
    updated = send(repo, token, number, payload)
    return serialize_issue_summary(updated)


def list_feedback_issue_comments(repo: str, token: str, number: int) -> list[dict]:
    raw = _github_api_json(
        "GET",
        f"/repos/{repo}/issues/{number}/comments",
        token,
        query={"per_page": 100},
    )
    if not isinstance(raw, list):
        raise FeedbackError("Respuesta inesperada al leer comentarios.")
    return [serialize_comment(c) for c in raw]


def build_comment_body(*, username: str, text: str, image_markdown: list[tuple[str, str]] | None = None) -> str:
    clean = (text or "").strip()
    if not clean and not image_markdown:
        raise FeedbackError("El comentario es obligatorio.")
    body = f"**Usuario:** {(username or '').strip() or 'desconocido'}\n\n{clean}"
    if image_markdown:
        body = append_images_to_issue_body(body, image_markdown)
    return body[:8000]


def post_feedback_issue_comment(
    *,
    repo: str,
    token: str,
    number: int,
    username: str,
    text: str,
    image_markdown: list[tuple[str, str]] | None = None,
    poster: Callable[..., dict] | None = None,
) -> dict:
    payload = {"body": build_comment_body(username=username, text=text, image_markdown=image_markdown)}
    send = poster or (lambda r, t, n, p: _github_api_json("POST", f"/repos/{r}/issues/{n}/comments", t, body=p))
    created = send(repo, token, number, payload)
    return serialize_comment(created)


def _github_headers(token: str, *, content_type: str = "application/json") -> dict:
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "User-Agent": "chessinsightai-feedback",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def feedback_attachments_branch() -> str:
    raw = (os.environ.get("GITHUB_FEEDBACK_ATTACHMENTS_BRANCH") or DEFAULT_ATTACHMENTS_BRANCH).strip()
    return raw or DEFAULT_ATTACHMENTS_BRANCH


def _github_error_message(detail: str, *, status: int) -> str:
    try:
        parsed = json.loads(detail)
    except json.JSONDecodeError:
        return detail or f"GitHub respondió {status}."
    message = (parsed.get("message") or "").strip()
    combined = message
    errors = parsed.get("errors")
    if isinstance(errors, list):
        for item in errors:
            if isinstance(item, dict) and item.get("message"):
                combined = f"{combined}\n{item['message']}".strip()
    lower = combined.lower()
    if status == 409 and ("pull request" in lower or "repository rule" in lower):
        branch = feedback_attachments_branch()
        return (
            "GitHub bloquea commits directos en la rama protegida (reglas del repo: solo vía PR). "
            f"Los adjuntos se suben a la rama «{branch}»; creala en el remoto o eximila de la regla, "
            "o configurá FEEDBACK_ATTACHMENT_PUBLIC_BASE_URL con la URL pública de la API."
        )
    if status in (401, 403):
        return "El token de GitHub no puede subir adjuntos (necesita permiso Contents: Read and write en el repo)."
    return combined or f"GitHub respondió {status} al subir la imagen."


def _repo_default_branch_sha(repo: str, token: str) -> tuple[str, str]:
    request = urllib.request.Request(
        f"{GITHUB_API}/repos/{repo}",
        headers=_github_headers(token, content_type=None),
        method="GET",
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        meta = json.loads(response.read().decode("utf-8"))
    default_name = meta["default_branch"]
    ref_req = urllib.request.Request(
        f"{GITHUB_API}/repos/{repo}/git/ref/heads/{urllib.parse.quote(default_name)}",
        headers=_github_headers(token, content_type=None),
        method="GET",
    )
    with urllib.request.urlopen(ref_req, timeout=20) as ref_response:
        ref = json.loads(ref_response.read().decode("utf-8"))
    return default_name, ref["object"]["sha"]


def _ensure_attachments_branch(repo: str, token: str, branch: str) -> None:
    encoded_branch = urllib.parse.quote(branch)
    check = urllib.request.Request(
        f"{GITHUB_API}/repos/{repo}/git/ref/heads/{encoded_branch}",
        headers=_github_headers(token, content_type=None),
        method="GET",
    )
    try:
        urllib.request.urlopen(check, timeout=20)
        return
    except urllib.error.HTTPError as exc:
        if exc.code != 404:
            return
    _, base_sha = _repo_default_branch_sha(repo, token)
    create = urllib.request.Request(
        f"{GITHUB_API}/repos/{repo}/git/refs",
        data=json.dumps({"ref": f"refs/heads/{branch}", "sha": base_sha}).encode("utf-8"),
        headers=_github_headers(token),
        method="POST",
    )
    try:
        urllib.request.urlopen(create, timeout=20)
    except urllib.error.HTTPError as exc:
        if exc.code == 422:
            return
        detail = exc.read().decode("utf-8", errors="replace")
        raise FeedbackError(_github_error_message(detail, status=exc.code)) from exc


def upload_feedback_image_to_github(
    *,
    repo: str,
    token: str,
    attachment_id: str,
    filename: str,
    data: bytes,
    mime: str,
) -> str:
    """Store image on a dedicated repo branch (not default) so branch rules allow direct API commits."""
    branch = feedback_attachments_branch()
    _ensure_attachments_branch(repo, token, branch)
    ext = mimetypes.guess_extension(mime) or ""
    if ext == ".jpe":
        ext = ".jpg"
    if not ext:
        ext = os.path.splitext(filename or "")[1] or ".bin"
    path = f".feedback/attachments/{attachment_id}{ext}"
    encoded_path = "/".join(urllib.parse.quote(part) for part in path.split("/"))
    payload = {
        "message": f"feedback: attachment {attachment_id}",
        "content": base64.b64encode(data).decode("ascii"),
        "branch": branch,
        "committer": {
            "name": "chessinsightai-feedback",
            "email": "41898282+github-actions[bot]@users.noreply.github.com",
        },
    }
    request = urllib.request.Request(
        f"{GITHUB_API}/repos/{repo}/contents/{encoded_path}",
        data=json.dumps(payload).encode("utf-8"),
        headers=_github_headers(token),
        method="PUT",
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            body = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise FeedbackError(_github_error_message(detail, status=exc.code)) from exc
    except urllib.error.URLError as exc:
        raise FeedbackError("No se pudo contactar a GitHub para subir la imagen.") from exc
    content = body.get("content") or {}
    url = (content.get("download_url") or "").strip()
    if not url:
        owner, name = repo.split("/", 1)
        url = f"https://raw.githubusercontent.com/{owner}/{name}/{branch}/{path}"
    return url


def build_issue(
    *,
    username: str,
    kind: str,
    title: str,
    description: str,
    image_markdown: list[tuple[str, str]] | None = None,
) -> dict:
    if kind not in KINDS:
        raise FeedbackError("El tipo tiene que ser bug o sugerencia.")
    clean_title = " ".join((title or "").split())
    clean_body = (description or "").strip()
    if not clean_title:
        raise FeedbackError("El título es obligatorio.")
    if not clean_body:
        raise FeedbackError("La descripción es obligatoria.")
    label_name, label = KINDS[kind]
    prefix = f"[{label_name}] "
    if not clean_title.lower().startswith(prefix.lower()):
        clean_title = prefix + clean_title
    body = (
        f"**Tipo:** {label_name}\n"
        f"**Usuario:** {(username or '').strip() or 'desconocido'}\n\n"
        f"{clean_body}"
    )
    if image_markdown:
        body = append_images_to_issue_body(body, image_markdown)
    return {
        "title": clean_title[:160],
        "body": body[:8000],
        "labels": [label],
    }


def create_feedback_issue(
    *,
    username: str,
    kind: str,
    title: str,
    description: str,
    image_markdown: Optional[List[Tuple[str, str]]] = None,
    poster: Optional[Callable[[str, str, dict], dict]] = None,
) -> dict:
    token = (os.environ.get("GITHUB_FEEDBACK_TOKEN") or os.environ.get("GITHUB_TOKEN") or "").strip()
    if not token:
        raise FeedbackError("El registro de reportes no está configurado.")
    repo = (os.environ.get("GITHUB_FEEDBACK_REPO") or DEFAULT_REPO).strip()
    payload = build_issue(
        username=username,
        kind=kind,
        title=title,
        description=description,
        image_markdown=image_markdown,
    )
    send = poster or _post_issue
    try:
        created = send(repo, token, payload)
    except FeedbackError as exc:
        if payload["labels"] and "label" in str(exc).lower():
            payload = {**payload, "labels": []}
            created = send(repo, token, payload)
        else:
            raise
    return {
        "number": created.get("number"),
        "url": created.get("html_url"),
        "title": created.get("title") or payload["title"],
    }


def _post_issue(repo: str, token: str, payload: dict) -> dict:
    request = urllib.request.Request(
        f"{GITHUB_API}/repos/{repo}/issues",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": "chessinsightai-feedback",
            "X-GitHub-Api-Version": "2022-11-28",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise FeedbackError(detail or f"GitHub respondió {exc.code}") from exc
    except urllib.error.URLError as exc:
        raise FeedbackError("No se pudo contactar a GitHub.") from exc
