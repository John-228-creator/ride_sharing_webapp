from fastapi import HTTPException
from database.pydantic_models import *
from database.structure import Passenger
from peewee import IntegrityError, DoesNotExist
from typing import List
from security import hash_password


# -------------------------------------------------------------------------
# ---------------------------------- GET ----------------------------------
# -------------------------------------------------------------------------

def getPassengerById(id: int) -> PassengerOut:
    try:
        passenger = Passenger.get_by_id(id)
        return PassengerOut.model_validate(passenger)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Passenger not found")


def getPassenger(params: PassengerQuery) -> List[PassengerOut]:
    query = Passenger.select()

    if params.id is not None:
        query = query.where(Passenger.id == params.id)
    if params.email is not None:
        query = query.where(Passenger.email.contains(params.email))
    if params.phone_number is not None:
        query = query.where(Passenger.phone_number == params.phone_number)

    return [PassengerOut.model_validate(passenger) for passenger in query]


# -------------------------------------------------------------------------
# -------------------------------- POST -----------------------------------
# -------------------------------------------------------------------------

def createPassenger(payload: PassengerCreate) -> PassengerOut:
    try:
        if payload.birth_date >= date.today():
            raise HTTPException(status_code=400, detail="Invalid birth date")

        data = payload.model_dump()
        data["password"] = hash_password(data["password"])

        passenger = Passenger.create(**data)
        return PassengerOut.model_validate(passenger)

    except IntegrityError:
        raise HTTPException(status_code=409, detail="Passenger already exists")


# -------------------------------------------------------------------------
# -------------------------------- PATCH ----------------------------------
# -------------------------------------------------------------------------

def updatePassenger(id: int, payload: PassengerUpdate) -> None:
    try:
        passenger = Passenger.get_by_id(id)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Passenger not found")

    data = payload.model_dump(exclude_unset=True)
    if not data:
        return None

    if "password" in data and data["password"]:
        data["password"] = hash_password(data["password"])

    for field, value in data.items():
        setattr(passenger, field, value)

    try:
        passenger.save()
    except IntegrityError:
        raise HTTPException(status_code=409, detail="Conflict updating passenger")


# -------------------------------------------------------------------------
# -------------------------------- DELETE ---------------------------------
# -------------------------------------------------------------------------

def deletePassengers(id: Optional[int]) -> int:
    if id is not None:
        deleted = Passenger.delete().where(Passenger.id == id).execute()
    else:
        deleted = Passenger.delete().execute()

    if deleted == 0:
        raise HTTPException(status_code=404, detail="Passenger not found")
    return deleted
