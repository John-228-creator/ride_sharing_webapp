from peewee import DoesNotExist, IntegrityError
from fastapi import HTTPException

from database.functions.users.passenger import updatePassenger
from database.pydantic_models import *
from database.structure import Driver, Passenger
from typing import List
from security import *


# -----------------------------------------------------------------------
# ------------------------------ HELPER ---------------------------------
# -----------------------------------------------------------------------

def buildDriverOut(driver: Driver) -> DriverOut:
    passenger = driver.passenger

    return DriverOut.model_validate({
        **passenger.__data__,
        "driver_id": driver.id,
        "car_model": driver.car_model,
        "car_color": driver.car_color
    })

# -------------------------------------------------------------------------
# -------------------------------- GET ------------------------------------
# -------------------------------------------------------------------------

def getDriverById(id: int) -> DriverOut:
    try:
        driver = Driver.get(Driver.id == id)
        return buildDriverOut(driver)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Driver not found")


def getDriver(params: DriverQuery) -> List[DriverOut]:
    query = Driver.select(Driver, Passenger).join(Passenger)

    if params.id is not None:
        query = query.where(Passenger.id == params.id)
    if params.email is not None:
        query = query.where(Passenger.email.contains(params.email))
    if params.phone_number is not None:
        query = query.where(Passenger.phone_number.contains(params.phone_number))

    return [buildDriverOut(driver) for driver in query]


# -------------------------------------------------------------------------
# -------------------------------- POST -----------------------------------
# -------------------------------------------------------------------------

def createDriver(payload: DriverCreate) -> DriverOut:
    try:
        data = payload.model_dump()

        car_model = data.pop("car_model")
        car_color = data.pop("car_color", None)

        data["password"] = hash_password(data["password"])

        passenger = Passenger.create(**data)
        driver = Driver.create(
            passenger=passenger,
            car_model=car_model,
            car_color=car_color
        )

        return buildDriverOut(driver)

    except IntegrityError:
        raise HTTPException(status_code=409, detail="Driver already exists")


def createDriverFromPassenger(payload: DriverCreateFromPassenger) -> DriverOut:
    try:
        passenger = Passenger.get_by_id(payload.passenger_id)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Passenger not found")

    try:
        driver = Driver.create(
            passenger=passenger,
            car_model=payload.car_model,
            car_color=payload.car_color,
        )
        return buildDriverOut(driver)

    except IntegrityError:
        raise HTTPException(status_code=409, detail="Driver already exists")


# -------------------------------------------------------------------------
# ------------------------------- PATCH -----------------------------------
# -------------------------------------------------------------------------

def updateDriver(id: int, payload: DriverUpdate):
    try:
        driver = Driver.get(Driver.passenger == id)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Driver not found")

    data = payload.model_dump(exclude_unset=True)

    if not data:
        raise HTTPException(status_code=400, detail="Empty request body")

    # Extract driver fields
    if "car_model" in data:
        driver.car_model = data.pop("car_model")

    if "car_color" in data:
        driver.car_color = data.pop("car_color")

    # The remaining fields are of Passenger
    if data:
        updatePassenger(id, PassengerUpdate(**data))

    try:
        driver.save()
    except IntegrityError:
        raise HTTPException(status_code=409, detail="Conflict updating driver")


# -------------------------------------------------------------------------
# ------------------------------ DELETE -----------------------------------
# -------------------------------------------------------------------------

def deleteDriver(passenger_id: int) -> int:
    # Verify the driver entry exists first so we can give a clear 404
    if not Driver.get_or_none(Driver.passenger == passenger_id):
        raise HTTPException(status_code=404, detail="Driver not found")

    # A driver IS a passenger: delete the Passenger row.
    # The FK on Driver has on_delete='CASCADE', so the Driver row is
    # removed automatically: no need to delete it separately.
    deleted = Passenger.delete().where(Passenger.id == passenger_id).execute()
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Driver not found")
    return deleted


def deleteDrivers() -> int:
    deleted = Driver.delete().execute()
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Drivers not found")
    return deleted