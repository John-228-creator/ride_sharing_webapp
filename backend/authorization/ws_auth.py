"""
Auth helper for WebSocket endpoints.

WebSocket connections cannot use the standard Depends() bearer-token
flow because browsers send the token as a query-param, not in a header.
"""
from fastapi import HTTPException

from authorization.auth import decode_token
from authorization.ROLES import ROLES


def ws_passenger_id(token: str) -> int:
    """
    Decode a JWT passed as a WebSocket query-param and return the
    passenger_id of the connecting user.

    Drivers are also allowed — their token carries both a driver id and
    the underlying passenger_id they share with the Passenger table.
    """
    try:
        payload = decode_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    role = payload.get("role")
    if role == ROLES["driver"]:
        pid = payload.get("passenger_id")
    else:
        pid = payload.get("id")

    if not pid:
        raise HTTPException(status_code=401, detail="Cannot resolve passenger from token")
    return pid
