from fastapi import APIRouter, Depends

from authorization.auth import require_passenger
from database.functions.users.driver import buildDriverOut
from database.functions.users.passenger import *
from database.pydantic_models import *
from database.structure import Driver
from dependencies import passenger_form_create, passenger_form_update
from utils import ok, fail


router = APIRouter(prefix="/passengers")


# ---------------------------------------------------------------
# -------------------------- GET --------------------------------
# ---------------------------------------------------------------

@router.get("", response_model=Response[List[PassengerOut]])
async def get_passengers(params: PassengerQuery = Depends()):
    data = getPassenger(params)
    if data is not None:
        msg = "Passenger(s) retrieved successfully" if len(data) > 0 else "No passenger found"
        return ok(data, msg)
    return fail("Failed to retrieve passenger(s)")


@router.get("/{id}", response_model=Response[PassengerOut])
async def get_passenger(id: int):
    data = getPassengerById(id)
    return ok(data, "Passenger retrieved successfully") if data else fail("Passenger not found")


@router.get("/{passenger_id}/driver")
async def get_driver_by_passenger(passenger_id: int):
    """Return the Driver record linked to a passenger, or 404 if not a driver."""
    driver = Driver.get_or_none(Driver.passenger_id == passenger_id)
    if driver is None:
        raise HTTPException(status_code=404, detail="This passenger is not a driver")
    return ok(buildDriverOut(driver), "Driver retrieved successfully")


# ---------------------------------------------------------------
# --------------------------- POST ------------------------------
# ---------------------------------------------------------------

@router.post("", response_model=Response[PassengerOut])
async def create_passenger(payload: PassengerCreate = Depends(passenger_form_create)):
    passenger = createPassenger(payload)
    return ok(passenger, "Passenger created successfully") if passenger else fail("Passenger not created")


# ---------------------------------------------------------------
# --------------------------- PATCH -----------------------------
# ---------------------------------------------------------------

@router.patch("/{id}", status_code=204)
async def update_passenger(
    id: int,
    payload: PassengerUpdate = Depends(passenger_form_update),
    passenger: Passenger = Depends(require_passenger),
):
    if passenger.id != id:
        raise HTTPException(status_code=403, detail="You can only update your own profile")
    updatePassenger(id, payload)


# ---------------------------------------------------------------
# -------------------------- DELETE -----------------------------
# ---------------------------------------------------------------

@router.delete("/{id}", response_model=Response[int])
async def delete_passenger(id: int, passenger: Passenger = Depends(require_passenger)):
    if passenger.id != id:
        raise HTTPException(status_code=403, detail="You can only delete your own profile")
    deleted = deletePassengers(id)
    if deleted is not None and deleted > 0:
        return ok(deleted, "Passenger deleted successfully")
    return fail("Passenger not found")
