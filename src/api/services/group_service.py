"""LOG-FEAT-06/07: groups, membership, and instructor-owned student groups."""

from __future__ import annotations

import json

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models.coach_user_roles import user_has_instructor_role
from models.database_models import User, UserGroup, UserGroupMember, UserGroupRole

GROUP_ROLES = ("admin", "user")
MAX_NAME_LENGTH = 80


class GroupError(ValueError):
    """Invalid group name, role, or member list."""


class GroupNotFound(LookupError):
    """The group or user does not exist."""


def clean_group_name(name: str) -> str:
    cleaned = " ".join((name or "").split())
    if not cleaned:
        raise GroupError("El nombre del grupo es obligatorio.")
    if len(cleaned) > MAX_NAME_LENGTH:
        raise GroupError("El nombre del grupo es demasiado largo.")
    return cleaned


def normalize_group_roles(roles: list[str] | None) -> list[str]:
    chosen: list[str] = []
    for raw in roles or []:
        value = str(raw).strip()
        if value not in GROUP_ROLES:
            raise GroupError("Roles permitidos para el grupo: admin, user.")
        if value not in chosen:
            chosen.append(value)
    return chosen


def _role_values(raw) -> list[str]:
    if raw is None:
        return []
    if isinstance(raw, str):
        text = raw.strip()
        if text.startswith("["):
            try:
                parsed = json.loads(text)
            except json.JSONDecodeError:
                parsed = [text]
            return [str(item) for item in parsed]
        return [part.strip() for part in text.split(",") if part.strip()]
    return [str(item) for item in raw]


def _get_group(db: Session, group_id: int) -> UserGroup:
    group = db.query(UserGroup).filter(UserGroup.id == group_id).first()
    if group is None:
        raise GroupNotFound("El grupo no existe.")
    return group


def _require_instructor_user(db: Session, instructor_id: int) -> None:
    user = db.query(User.id, User.roles).filter(User.id == instructor_id).first()
    if user is None:
        raise GroupNotFound("El instructor no existe.")
    if not user_has_instructor_role(_role_values(user.roles)):
        raise GroupError("Solo una cuenta instructor puede quedar a cargo del grupo.")


def _to_dict(db: Session, group: UserGroup) -> dict:
    roles = [
        row.role
        for row in db.query(UserGroupRole)
        .filter(UserGroupRole.group_id == group.id)
        .order_by(UserGroupRole.role.asc())
        .all()
    ]
    member_rows = (
        db.query(UserGroupMember.user_id)
        .filter(UserGroupMember.group_id == group.id)
        .all()
    )
    user_ids = [row[0] for row in member_rows]
    users_by_id = {}
    if user_ids:
        for user_id, username, email in (
            db.query(User.id, User.username, User.email).filter(User.id.in_(user_ids)).all()
        ):
            users_by_id[user_id] = {
                "id": user_id,
                "username": username,
                "email": email,
            }
    members = [users_by_id[user_id] for user_id in user_ids if user_id in users_by_id]
    members.sort(key=lambda item: item["username"].lower())
    instructor_username = None
    if group.instructor_id is not None:
        instructor = (
            db.query(User.username).filter(User.id == group.instructor_id).first()
        )
        if instructor is not None:
            instructor_username = instructor[0]
    return {
        "id": group.id,
        "name": group.name,
        "roles": roles,
        "members": members,
        "instructor_id": group.instructor_id,
        "instructor_username": instructor_username,
    }


def list_groups(db: Session, instructor_id: int | None = None) -> list[dict]:
    query = db.query(UserGroup)
    if instructor_id is not None:
        query = query.filter(UserGroup.instructor_id == instructor_id)
    groups = query.order_by(UserGroup.name.asc()).all()
    return [_to_dict(db, group) for group in groups]


def user_has_group_admin_role(db: Session, user_id: int) -> bool:
    """True if the user belongs to a group whose roles include admin (LOG-FEAT-06)."""
    row = (
        db.query(UserGroupRole.role)
        .join(UserGroupMember, UserGroupMember.group_id == UserGroupRole.group_id)
        .filter(UserGroupMember.user_id == user_id, UserGroupRole.role == "admin")
        .first()
    )
    return row is not None


def can_manage_feedback_issues(db: Session | None, *, user_id: int | None, roles: list[str]) -> bool:
    if "admin" in (roles or []):
        return True
    if db is None or user_id is None:
        return False
    try:
        uid = int(user_id)
    except (TypeError, ValueError):
        return False
    return user_has_group_admin_role(db, uid)


def groups_for_users(db: Session, user_ids: list[int]) -> dict[int, dict]:
    if not user_ids:
        return {}
    rows = (
        db.query(UserGroupMember.user_id, UserGroup.id, UserGroup.name)
        .join(UserGroup, UserGroup.id == UserGroupMember.group_id)
        .filter(UserGroupMember.user_id.in_(user_ids))
        .all()
    )
    return {
        user_id: {"group_id": group_id, "group_name": name}
        for user_id, group_id, name in rows
    }


def create_group(db: Session, name: str, instructor_id: int | None = None) -> dict:
    if instructor_id is not None:
        _require_instructor_user(db, instructor_id)
    group = UserGroup(name=clean_group_name(name), instructor_id=instructor_id)
    db.add(group)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise GroupError("Ya existe un grupo con ese nombre.") from exc
    db.refresh(group)
    return _to_dict(db, group)


def update_group(
    db: Session,
    group_id: int,
    *,
    name: str | None = None,
    roles: list[str] | None = None,
    instructor_id: int | None = None,
    set_instructor: bool = False,
) -> dict:
    group = _get_group(db, group_id)
    if name is not None:
        group.name = clean_group_name(name)
    if roles is not None:
        normalized = normalize_group_roles(roles)
        db.query(UserGroupRole).filter(UserGroupRole.group_id == group.id).delete(
            synchronize_session=False
        )
        for role in normalized:
            db.add(UserGroupRole(group_id=group.id, role=role))
    if set_instructor:
        if instructor_id is None:
            group.instructor_id = None
        else:
            _require_instructor_user(db, instructor_id)
            group.instructor_id = instructor_id
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise GroupError("Ya existe un grupo con ese nombre.") from exc
    db.refresh(group)
    return _to_dict(db, group)


def delete_group(db: Session, group_id: int) -> None:
    group = _get_group(db, group_id)
    db.delete(group)
    db.commit()


def require_instructor_group(db: Session, group_id: int, instructor_id: int) -> UserGroup:
    group = _get_group(db, group_id)
    if group.instructor_id != instructor_id:
        raise GroupNotFound("El grupo no existe.")
    return group


def clear_instructor_assignments(db: Session, user_id: int) -> None:
    db.query(UserGroup).filter(UserGroup.instructor_id == user_id).update(
        {UserGroup.instructor_id: None},
        synchronize_session=False,
    )
    db.commit()


def _membership_by_user(db: Session, user_ids: list[int]) -> dict[int, UserGroup]:
    if not user_ids:
        return {}
    rows = (
        db.query(UserGroupMember.user_id, UserGroup)
        .join(UserGroup, UserGroup.id == UserGroupMember.group_id)
        .filter(UserGroupMember.user_id.in_(user_ids))
        .all()
    )
    return {user_id: group for user_id, group in rows}


def set_group_members(db: Session, group_id: int, user_ids: list[int]) -> dict:
    group = _get_group(db, group_id)
    unique_ids: list[int] = []
    for raw in user_ids:
        user_id = int(raw)
        if user_id not in unique_ids:
            unique_ids.append(user_id)
    if unique_ids:
        found = {
            row[0]
            for row in db.query(User.id).filter(User.id.in_(unique_ids)).all()
        }
        missing = [user_id for user_id in unique_ids if user_id not in found]
        if missing:
            raise GroupError("Hay usuarios que no existen.")
        db.query(UserGroupMember).filter(
            UserGroupMember.user_id.in_(unique_ids),
            UserGroupMember.group_id != group.id,
        ).delete(synchronize_session=False)
    db.query(UserGroupMember).filter(UserGroupMember.group_id == group.id).delete(
        synchronize_session=False
    )
    for user_id in unique_ids:
        db.add(UserGroupMember(group_id=group.id, user_id=user_id))
    db.commit()
    return _to_dict(db, group)


def set_instructor_group_members(
    db: Session, group_id: int, user_ids: list[int], instructor_id: int
) -> dict:
    group = require_instructor_group(db, group_id, instructor_id)
    unique_ids: list[int] = []
    for raw in user_ids:
        user_id = int(raw)
        if user_id not in unique_ids:
            unique_ids.append(user_id)
    users = []
    if unique_ids:
        users = (
            db.query(User.id, User.roles).filter(User.id.in_(unique_ids)).all()
        )
        found = {user.id for user in users}
        missing = [user_id for user_id in unique_ids if user_id not in found]
        if missing:
            raise GroupError("Hay usuarios que no existen.")
    memberships = _membership_by_user(db, unique_ids)
    for user in users:
        roles = _role_values(user.roles)
        if roles != ["user"]:
            raise GroupError("El grupo de alumnos solo admite cuentas user.")
        current = memberships.get(user.id)
        if current is None or current.id == group.id:
            continue
        if current.instructor_id != instructor_id:
            raise GroupError("Ese alumno ya pertenece a un grupo que no gestionás.")
    if unique_ids:
        db.query(UserGroupMember).filter(
            UserGroupMember.user_id.in_(unique_ids),
            UserGroupMember.group_id != group.id,
        ).delete(synchronize_session=False)
    db.query(UserGroupMember).filter(UserGroupMember.group_id == group.id).delete(
        synchronize_session=False
    )
    for user_id in unique_ids:
        db.add(UserGroupMember(group_id=group.id, user_id=user_id))
    db.commit()
    return _to_dict(db, group)


def list_instructor_students(db: Session, instructor_id: int) -> list[dict]:
    owned_ids = {
        row[0]
        for row in db.query(UserGroup.id)
        .filter(UserGroup.instructor_id == instructor_id)
        .all()
    }
    memberships = {
        user_id: (group_id, name)
        for user_id, group_id, name in (
            db.query(UserGroupMember.user_id, UserGroup.id, UserGroup.name)
            .join(UserGroup, UserGroup.id == UserGroupMember.group_id)
            .all()
        )
    }
    students = []
    for user in (
        db.query(User.id, User.username, User.email, User.roles)
        .order_by(User.username.asc())
        .all()
    ):
        if _role_values(user.roles) != ["user"]:
            continue
        membership = memberships.get(user.id)
        if membership is not None and membership[0] not in owned_ids:
            continue
        students.append(
            {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "group_id": membership[0] if membership else None,
                "group_name": membership[1] if membership else None,
            }
        )
    return students


def assign_user_group(db: Session, user_id: int, group_id: int | None) -> None:
    user = db.query(User.id).filter(User.id == user_id).first()
    if user is None:
        raise GroupNotFound("Usuario no encontrado.")
    db.query(UserGroupMember).filter(UserGroupMember.user_id == user_id).delete(
        synchronize_session=False
    )
    if group_id is None:
        db.commit()
        return
    if db.query(UserGroup.id).filter(UserGroup.id == group_id).first() is None:
        db.rollback()
        raise GroupNotFound("El grupo no existe.")
    db.add(UserGroupMember(group_id=group_id, user_id=user_id))
    db.commit()
