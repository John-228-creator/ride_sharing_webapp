from fastapi import APIRouter, Depends

from authorization.auth import require_driver, require_passenger
from database.functions.users.driver import *
from database.functions.routes.routes import getRoutes
from database.pydantic_models import *
from dependencies import driver_form_update, driver_form_create
from utils import ok, fail

router = APIRouter(prefix="/drivers")


# ---------------------------------------------------------------
# -------------------------- GET --------------------------------
# ---------------------------------------------------------------

@router.get("", response_model=Response[List[DriverOut]])
async def get_drivers(params: DriverQuery = Depends()):
    data = getDriver(params)
    if data is not None:
        msg = "Driver(s) retrieved successfully" if len(data) > 0 else "No driver found"
        return ok(data, msg)
    return fail("Failed to retrieve driver(s)")


@router.get("/{id}/routes", response_model=Response[List[RoutesOut]])
async def get_own_routes(id: int, include_past: bool = False, driver: Driver = Depends(require_driver)):
    """Return routes that belong to the authenticated driver."""
    if driver.id != id:
        raise HTTPException(status_code=403, detail="You can only view your own routes")
    params = RoutesQuery(driver_id=id, include_past=include_past)
    data   = getRoutes(params)
    msg    = "Route(s) retrieved successfully" if data and len(data) > 0 else "No route found"
    return ok(data, msg)


@router.get("/{id}", response_model=Response[DriverOut])
async def get_driver(id: int):
    data = getDriverById(id)
    return ok(data, "Driver retrieved successfully") if data else fail("Driver not found")


# ---------------------------------------------------------------
# --------------------------- POST ------------------------------
# ---------------------------------------------------------------

@router.post("/create-new", response_model=Response[DriverOut])
async def create_driver(payload: DriverCreate = Depends(driver_form_create)):
    driver = createDriver(payload)
    return ok(driver, "Driver created successfully") if driver else fail("Driver not created")


@router.post("/create-from-passenger/{passenger_id}", response_model=Response[DriverOut])
async def create_driver_from_passenger(
    passenger_id: int,
    payload: DriverCreateFromPassenger = Depends(),
    passenger: Passenger = Depends(require_passenger),
):
    if passenger.id != passenger_id:
        raise HTTPException(status_code=403, detail="You can only upgrade your own account to driver")

    if Driver.get_or_none(Driver.passenger_id == passenger.id) is not None:
        raise HTTPException(status_code=409, detail="This account is already a driver")

    driver = createDriverFromPassenger(payload)
    return ok(driver, "Driver created successfully") if driver else fail("Driver not created")


# ---------------------------------------------------------------
# -------------------------- PATCH ------------------------------
# ---------------------------------------------------------------

@router.patch("/{id}", status_code=204)
async def update_driver(
    id: int,
    payload: DriverUpdate = Depends(driver_form_update),
    driver: Driver = Depends(require_driver),
):
    if driver.passenger_id != id:
        raise HTTPException(status_code=403, detail="You can only update your own profile")
    updateDriver(id, payload)


# ---------------------------------------------------------------
# -------------------------- DELETE -----------------------------
# ---------------------------------------------------------------

@router.delete("/{id}", response_model=Response[int])
async def delete_driver(id: int, driver: Driver = Depends(require_driver)):
    if driver.passenger_id != id:
        raise HTTPException(status_code=403, detail="You can only delete your own profile")
    deleted = deleteDriver(id)
    if deleted is not None:
        msg = "Driver deleted successfully" if deleted > 0 else "No driver found"
        return ok(deleted, msg)
    return fail("Failed to delete driver")
