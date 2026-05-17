"""
Token-based auth helper for WebSocket endpoints.

WebSocket connections cannot use HTTP headers the same way REST calls do, so
the token is passed as a query-parameter (?token=...) and decoded here.
"""
from fastapi import HTTPException

from authorization.auth import decode_token
from authorization.ROLES import ROLES


def ws_passenger_id(token: str) -> int:
    """
    Decode a JWT and return the passenger_id it represents.

    Works for both plain passenger tokens (payload["id"]) and driver tokens
    (payload["passenger_id"]) because drivers also have a passenger row.

    Raises HTTPException(401) on any failure so callers can close the socket.
    """
    try:
        payload = decode_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    role = payload.get("role")
    pid  = payload.get("passenger_id") if role == ROLES["driver"] else payload.get("id")

    if not pid:
        raise HTTPException(status_code=401, detail="Cannot resolve passenger from token")

    return pid
