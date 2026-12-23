"""EX-FEAT-01: clone instructor games or a full study into assigned students' libraries."""

from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from models.coach_user_roles import user_has_instructor_role
from models.database_models import UserGroup, UserGroupMember
from modules.module07.ingest import parse_games_from_pgn_text
from modules.module07.repository import (
    _owned_study_rows,
    create_games_from_ingest,
    get_game,
)
from modules.module07.study_library import group_study_chapters
from services.group_service import list_groups


class ExportError(ValueError):
    """The instructor cannot export this material to those destinations."""


def require_instructor_roles(roles: list | None) -> None:
    if not user_has_instructor_role(roles or []):
        raise ExportError("Solo una cuenta instructor puede enviar partidas o estudios.")


def list_export_targets(db: Session, instructor_id: int) -> dict[str, Any]:
    groups = list_groups(db, instructor_id=instructor_id)
    students = []
    seen: set[int] = set()
    for group in groups:
        for member in group.get("members") or []:
            user_id = int(member["id"])
            if user_id in seen:
                continue
            seen.add(user_id)
            students.append(
                {
                    "id": user_id,
                    "username": member["username"],
                    "group_id": group["id"],
                    "group_name": group["name"],
                }
            )
    students.sort(key=lambda item: item["username"].lower())
    return {
        "groups": [{"id": group["id"], "name": group["name"]} for group in groups],
        "students": students,
    }


def resolve_recipient_ids(
    db: Session,
    instructor_id: int,
    *,
    student_ids: list[int] | None,
    group_ids: list[int] | None,
) -> list[int]:
    owned = {
        row[0]
        for row in db.query(UserGroup.id).filter(UserGroup.instructor_id == instructor_id).all()
    }
    wanted_groups: list[int] = []
    for raw in group_ids or []:
        group_id = int(raw)
        if group_id not in owned:
            raise ExportError("Solo podés enviar a tus grupos de alumnos.")
        if group_id not in wanted_groups:
            wanted_groups.append(group_id)

    assigned = {
        row[0]
        for row in db.query(UserGroupMember.user_id)
        .filter(UserGroupMember.group_id.in_(owned or [-1]))
        .all()
    }
    recipients: list[int] = []
    for group_id in wanted_groups:
        for row in (
            db.query(UserGroupMember.user_id)
            .filter(UserGroupMember.group_id == group_id)
            .all()
        ):
            user_id = int(row[0])
            if user_id not in recipients:
                recipients.append(user_id)

    for raw in student_ids or []:
        user_id = int(raw)
        if user_id not in assigned:
            raise ExportError("Solo podés enviar a alumnos de tus grupos.")
        if user_id not in recipients:
            recipients.append(user_id)

    if not recipients:
        raise ExportError("Elegí al menos un alumno o un grupo con alumnos.")
    return recipients


def collect_export_games(
    db: Session,
    instructor_id: int,
    *,
    game_ids: list[str] | None,
    study_name: str | None,
) -> list[dict[str, Any]]:
    ordered_ids: list[str] = []
    study = str(study_name or "").strip()
    if study:
        studies = group_study_chapters(_owned_study_rows(db, instructor_id))
        found = next((item for item in studies if item["study_name"] == study), None)
        if found is None:
            raise ExportError("No hay un estudio con ese nombre.")
        for chapter in found["chapters"]:
            game_id = str(chapter["game_id"])
            if game_id not in ordered_ids:
                ordered_ids.append(game_id)
    for raw in game_ids or []:
        game_id = str(raw or "").strip()
        if game_id and game_id not in ordered_ids:
            ordered_ids.append(game_id)
    if not ordered_ids:
        raise ExportError("Elegí partidas o un estudio para enviar.")

    games: list[dict[str, Any]] = []
    for game_id in ordered_ids:
        game = get_game(db, game_id, instructor_id)
        if game is None or not (game.pgn or "").strip():
            raise ExportError("Hay partidas que no están en tu biblioteca.")
        prov = game.import_provenance if isinstance(game.import_provenance, dict) else {}
        games.append(
            {
                "game_id": game.id,
                "pgn": game.pgn,
                "corpus_type": game.corpus_type or "personal",
                "study_order": str(prov.get("study_order") or "").strip() or None,
                "display_title": str(prov.get("display_title") or "").strip() or None,
            }
        )
    return games


def export_material_to_students(
    db: Session,
    instructor_id: int,
    *,
    game_ids: list[str] | None = None,
    study_name: str | None = None,
    student_ids: list[int] | None = None,
    group_ids: list[int] | None = None,
) -> dict[str, Any]:
    recipients = resolve_recipient_ids(
        db, instructor_id, student_ids=student_ids, group_ids=group_ids
    )
    games = collect_export_games(
        db, instructor_id, game_ids=game_ids, study_name=study_name
    )
    deliveries = []
    for student_id in recipients:
        created = 0
        updated = 0
        for index, item in enumerate(games):
            parsed = parse_games_from_pgn_text(item["pgn"], max_games=1)
            if not parsed.games:
                raise ExportError("Hay partidas sin PGN válido.")
            provenance = {
                "exported_by_user_id": instructor_id,
                "source_game_id": item["game_id"],
            }
            if item["study_order"]:
                provenance["study_order"] = item["study_order"]
            elif study_name:
                provenance["study_order"] = f"{index:04d}"
            if item["display_title"]:
                provenance["display_title"] = item["display_title"]
            _rows, flags = create_games_from_ingest(
                db,
                owner_user_id=student_id,
                parsed_games=parsed.games,
                corpus_type=item["corpus_type"],
                source="instructor_export",
                imported_by=str(instructor_id),
                import_provenance=[provenance],
            )
            if flags and flags[0]:
                created += 1
            else:
                updated += 1
        deliveries.append(
            {
                "student_id": student_id,
                "created": created,
                "updated": updated,
            }
        )
    return {
        "games": len(games),
        "students": len(recipients),
        "deliveries": deliveries,
    }
