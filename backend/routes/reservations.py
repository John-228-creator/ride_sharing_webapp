from typing import List

from fastapi import APIRouter, Depends, HTTPException

from authorization.auth import require_user, require_passenger
from authorization.pydantic_models import JwtTokenPayload
from authorization.ROLES import ROLES
from database.functions.routes.reservations import getReservations, createReservations, deleteReservations
from database.pydantic_models import Response, ReservationsOut, ReservationsCreate, ReservationsQuery, ReservationsDelete
from database.structure import Passenger, Routes
from utils import ok, fail

router = APIRouter(prefix="/reservations")


# ---------------------------------------------------------------
# ------------------------- GET ---------------------------------
# ---------------------------------------------------------------

@router.get("", response_model=Response[List[ReservationsOut]])
async def get_reservations(
    params: ReservationsQuery = Depends(),
    _: Passenger = Depends(require_passenger),
):
    data = getReservations(params)
    msg  = "Reservation(s) retrieved successfully" if data and len(data) > 0 else "No reservations found"
    return ok(data, msg)


# ---------------------------------------------------------------
# ------------------------- POST --------------------------------
# ---------------------------------------------------------------

@router.post("", response_model=Response[ReservationsOut])
async def create_reservation(
    payload: ReservationsCreate,
    passenger: Passenger = Depends(require_passenger),
):
    if passenger.id != payload.passenger_id:
        raise HTTPException(status_code=403, detail="You can only create reservations for yourself")
    reservation = createReservations(payload)
    return ok(reservation, "Reservation created successfully") if reservation else fail("Reservation not created")


# ---------------------------------------------------------------
# -------------------------- DELETE -----------------------------
# ---------------------------------------------------------------

@router.delete("", response_model=Response[int])
async def delete_reservation(
    params: ReservationsDelete = Depends(),
    user: JwtTokenPayload = Depends(require_user),
):
    if params.passenger_id is not None:
        if user.role not in (ROLES["passenger"], ROLES["driver"]):
            raise HTTPException(status_code=403, detail="You must be logged in as a passenger or driver")
        if user.effective_passenger_id != params.passenger_id:
            raise HTTPException(status_code=403, detail="You can only cancel your own reservations")
    else:
        if user.role != ROLES["driver"]:
            raise HTTPException(status_code=403, detail="Only drivers can cancel all reservations on a route")

        route = Routes.get_or_none(Routes.id == params.route_id)
        if route is None:
            raise HTTPException(status_code=404, detail="Reservation's route not found")
        if route.driver_id != user.id:  # type: ignore[attr-defined]
            raise HTTPException(status_code=403, detail="You can only cancel reservations on your own routes")

    deleted = deleteReservations(params)
    if deleted is not None and deleted > 0:
        return ok(deleted, "Reservations deleted successfully")
    return fail("Reservations not found")
