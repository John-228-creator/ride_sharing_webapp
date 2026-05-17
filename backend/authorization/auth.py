import os, jwt, redis
import time

from dotenv import load_dotenv
from fastapi import HTTPException, Header, Depends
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

pool = redis.ConnectionPool(
    host=REDIS_HOST,
    port=REDIS_PORT,
    decode_responses=True
)
redis_client = redis.Redis(connection_pool=pool)


# ------------------------- HELPERS -------------------------

def decode_token(token):
    if redis_client.get(token):
        raise Exception("Token invalidated")
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])


# ------------------------ FUNCTIONS ------------------------

def login(payload: Login) -> LoginOut:
    passenger = Passenger.get_or_none(Passenger.email == payload.email)

    if not passenger:
        raise HTTPException(status_code=404, detail="User not found")

    driver = Driver.get_or_none(Driver.passenger_id == passenger.id)
    role = ROLES["driver"] if driver else ROLES["passenger"]

    if not verify_password(payload.password, passenger.password):
        raise HTTPException(status_code=400, detail="Incorrect credentials")

    userPayload = {
        "email": payload.email,
        "role": role,
        "id": driver.id if driver else passenger.id,
        "passenger_id": passenger.id,
        "exp": int(time.time()) + JWT_EXP_DELTA_SECONDS
    }

    token = jwt.encode(userPayload, JWT_SECRET, algorithm=JWT_ALGORITHM)

    return LoginOut(success=True, message="User logged in successfully", token=token)


def validate(payload: Validate) -> ValidateOut:
    try:
        decode_token(payload.token)
        return ValidateOut(success=True, message="Valid")
    except Exception as e:
        return ValidateOut(success=False, message=str(e))


def invalidate(payload: Invalidate) -> InvalidateOut:
    try:
        data = jwt.decode(payload.token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        exp = data.get("exp", int(time.time() + 60))
        ttl = max(exp - int(time.time()), 1)
        redis_client.setex(payload.token, ttl, "blacklisted")
        return InvalidateOut(success=True)
    except jwt.InvalidTokenError:
        return InvalidateOut(success=True)


# ----------------------- DEPENDENCIES ------------------------

def require_user(authorization: Optional[str] = Header(None)) -> JwtTokenPayload:
    if authorization is None:
        raise HTTPException(status_code=401, detail="You are not logged in")

    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=400, detail="Invalid authorization header")

    token = authorization.split(" ")[1]

    validation = validate(Validate(token=token))
    if not validation.success:
        raise HTTPException(status_code=401, detail=validation.message)

    return JwtTokenPayload(**(jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])))


def require_passenger(
    passenger_id: Optional[int] = None,
    payload: JwtTokenPayload = Depends(require_user)
) -> Passenger:
    """
    Resolve the authenticated user to their Passenger row.

    Drivers ARE passengers: they have a linked Passenger record and must be
    able to browse routes, make reservations, post ratings, and manage their
    own passenger profile.  The token always carries `passenger_id` (the
    Passenger PK) alongside `id` (which is the Driver PK for drivers), so we
    can resolve the correct row for both roles without an extra join.
    """
    if payload.role not in (ROLES["passenger"], ROLES["driver"]):
        raise HTTPException(status_code=403, detail="Invalid role")

    pk = payload.effective_passenger_id  # Passenger PK regardless of role

    try:
        passenger = Passenger.get_by_id(pk)
    except DoesNotExist:
        raise HTTPException(status_code=403, detail="Passenger record not found")

    # Optional per-resource ownership guard (callers may supply passenger_id
    # as a path/query param to restrict access to a specific passenger).
    if passenger_id is not None and passenger.id != passenger_id:
        raise HTTPException(status_code=403, detail="You are not the required passenger")

    return passenger


def require_driver(
    driver_id: Optional[int] = None,
    payload: JwtTokenPayload = Depends(require_user)
) -> Driver:

    payload_id = payload.id
    role = payload.role

    if role != ROLES["driver"]:
        raise HTTPException(status_code=403, detail="Invalid role")

    try:
        driver = Driver.get_by_id(payload_id)
    except DoesNotExist:
        raise HTTPException(status_code=403, detail="You are not a driver")

    if driver_id is not None and payload_id != driver_id:
        raise HTTPException(status_code=403, detail="You are not the required driver")

    return driver