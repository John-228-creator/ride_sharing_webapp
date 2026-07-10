import os, jwt, redis, json
import time

from urllib.parse import quote
from dotenv import load_dotenv
from fastapi import HTTPException, Depends, Cookie, Response
from peewee import DoesNotExist

from authorization.ROLES import ROLES
from database.structure import Passenger, Driver
from authorization.pydantic_models import *
from security import verify_password

# -------------------- VARIABLES -------------------
load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM")
JWT_EXP_DELTA_SECONDS = int(os.getenv("JWT_EXP_DELTA_SECONDS"))
REDIS_HOST = os.getenv("REDIS_HOST")
REDIS_PORT = int(os.getenv("REDIS_PORT"))

# ---------------------- REDIS ----------------------

pool = redis.ConnectionPool(host=REDIS_HOST, port=REDIS_PORT, decode_responses=True)
redis_client = redis.Redis(connection_pool=pool)


# ------------------------- HELPERS -------------------------

def decode_token(token):
    if redis_client.get(token):
        raise Exception("Token invalidated")
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])


def _set_cookies(response: Response, token: str):
    """Set both auth cookies: the httpOnly JWT and the readable metadata cookie."""
    token_fields = decode_token(token)
    print(token_fields)

    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=JWT_EXP_DELTA_SECONDS
    )

    meta = {
        "role": token_fields["role"],
        "id": token_fields["id"],
        "passenger_id": token_fields["passenger_id"]
    }

    response.set_cookie(
        key="auth_meta",
        value=quote(json.dumps(meta)),
        httponly=False,
        secure=False,
        samesite="lax",
        max_age=JWT_EXP_DELTA_SECONDS
    )


def _clear_cookies(response: Response):
    response.delete_cookie("access_token")
    response.delete_cookie("auth_meta")


# ------------------------ FUNCTIONS ------------------------

def login(payload: Login, response: Response) -> LoginOut:
    passenger = Passenger.get_or_none(Passenger.email == payload.email)
    if not passenger:
        raise HTTPException(status_code=404, detail="User not found")

    driver = Driver.get_or_none(Driver.passenger_id == passenger.id)
    role = ROLES["driver"] if driver else ROLES["passenger"]

    if not verify_password(payload.password, passenger.password):
        raise HTTPException(status_code=400, detail="Incorrect credentials")

    user_id = driver.id if driver else passenger.id

    token_payload = {
        "email": payload.email,
        "role": role,
        "id": user_id,
        "passenger_id": passenger.id,
        "exp": int(time.time()) + JWT_EXP_DELTA_SECONDS
    }
    token = jwt.encode(token_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

    _set_cookies(response, token)

    return LoginOut(success=True, message="User logged in successfully")


def validate(payload: Validate) -> ValidateOut:
    try:
        decode_token(payload.token)
        return ValidateOut(success=True, message="Valid")
    except Exception as e:
        return ValidateOut(success=False, message=str(e))


def invalidate(response: Response, access_token: Optional[str] = Cookie(None)) -> InvalidateOut:
    if access_token:
        try:
            data = jwt.decode(access_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            exp = data.get("exp", int(time.time() + 60))
            ttl = max(exp - int(time.time()), 1)
            redis_client.setex(access_token, ttl, "blacklisted")
        except jwt.InvalidTokenError:
            pass

    _clear_cookies(response)
    return InvalidateOut(success=True)


# ----------------------- DEPENDENCIES ------------------------

def require_user(access_token: Optional[str] = Cookie(None)) -> JwtTokenPayload:
    if access_token is None:
        raise HTTPException(status_code=401, detail="You are not logged in")

    validation = validate(Validate(token=access_token))
    if not validation.success:
        raise HTTPException(status_code=401, detail=validation.message)

    return JwtTokenPayload(**(jwt.decode(access_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])))


def get_me(payload: JwtTokenPayload = Depends(require_user)) -> MeOut:
    return MeOut(
        id=payload.id,
        role=payload.role,
        passenger_id=payload.passenger_id,
        email=payload.email
    )


def require_passenger(
    passenger_id: Optional[int] = None,
    payload: JwtTokenPayload = Depends(require_user)
) -> Passenger:
    if payload.role not in (ROLES["passenger"], ROLES["driver"]):
        raise HTTPException(status_code=403, detail="Invalid role")

    pk = payload.effective_passenger_id

    try:
        passenger = Passenger.get_by_id(pk)
    except DoesNotExist:
        raise HTTPException(status_code=403, detail="Passenger record not found")

    if passenger_id is not None and passenger.id != passenger_id:
        raise HTTPException(status_code=403, detail="You are not the required passenger")

    return passenger


def require_driver(
    driver_id: Optional[int] = None,
    payload: JwtTokenPayload = Depends(require_user)
) -> Driver:
    payload_id = payload.id
    role       = payload.role

    if role != ROLES["driver"]:
        raise HTTPException(status_code=403, detail="Invalid role")

    try:
        driver = Driver.get_by_id(payload_id)
    except DoesNotExist:
        raise HTTPException(status_code=403, detail="You are not a driver")

    if driver_id is not None and payload_id != driver_id:
        raise HTTPException(status_code=403, detail="You are not the required driver")

    return driver