# backend/app/core/deps.py
#
# Authentication and role-based authorization dependencies.
#
# Before this file existed, decode_access_token() (in security.py) was
# defined but never called anywhere in the codebase — meaning no route
# actually verified the JWT on incoming requests, and no route checked
# role at all. Every endpoint was reachable by anyone who could reach
# the API, regardless of login state. This file closes that gap.
#
# The frontend (api/client.js) already attaches the token via an axios
# interceptor on every request, reading from localStorage — so this
# works immediately once wired into routes, with no frontend changes
# needed for the token to start being sent (it already was).

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.orm.user import User
from app.core.security import decode_access_token

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """
    Extracts and validates the JWT from the Authorization header,
    then loads the corresponding User from the database.

    Raises 401 if the token is missing, invalid, expired, or refers
    to a user that no longer exists.
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated — missing Authorization header.",
        )

    payload = decode_access_token(credentials.credentials)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        )

    user_id = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token payload is missing the user identifier.",
        )

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User for this token no longer exists.",
        )

    return user


def require_role(allowed_roles: list[str]):
    """
    Dependency factory — returns a dependency that only allows through
    users whose role is in allowed_roles. Use per-route:

        @router.post("/", dependencies=[Depends(require_role(["inspector"]))])

    or, if the route body also needs the user object:

        def my_route(user: User = Depends(require_role(["manager", "admin"]))):
            ...
    """
    def dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This action requires one of the following roles: {', '.join(allowed_roles)}.",
            )
        return user

    return dependency
