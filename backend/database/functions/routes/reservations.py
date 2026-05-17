from peewee import IntegrityError
from fastapi import HTTPException

from database.pydantic_models import *
from database.structure import Reservations, Routes, Passenger
from typing import List


# -------------------------------------------------------------------------
# ------------------------------- HELPER ----------------------------------
# -------------------------------------------------------------------------

def buildReservationOut(reservation: Reservations) -> ReservationsOut:
    return ReservationsOut.model_validate({
        "route_id": reservation.route_id_id,
        "passenger_id": reservation.passenger_id_id,
    })


# -------------------------------------------------------------------------
# -------------------------------- GET ------------------------------------
# -------------------------------------------------------------------------

def getReservations(params: ReservationsQuery) -> List[ReservationsOut]:
    query = Reservations.select()

    if params.route_id is not None:
        query = query.where(Reservations.route_id == params.route_id)
    if params.passenger_id is not None:
        query = query.where(Reservations.passenger_id == params.passenger_id)

    return [buildReservationOut(r) for r in query]


# -------------------------------------------------------------------------
# --------------------------------- POST ----------------------------------
# -------------------------------------------------------------------------

def createReservations(payload: ReservationsCreate) -> ReservationsOut:
    try:
        # Check route exists
        route = Routes.get_or_none(payload.route_id)
        if not route:
            raise HTTPException(status_code=404, detail="Route not found")

        # Check passenger exists
        if not Passenger.select().where(Passenger.id == payload.passenger_id).exists():
            raise HTTPException(status_code=404, detail="Passenger not found")

        # Check composite PK uniqueness (route + passenger)
        already_reserved = Reservations.get_or_none(
            Reservations.route_id == payload.route_id,
            Reservations.passenger_id == payload.passenger_id,
        )
        if already_reserved:
            raise HTTPException(status_code=409, detail="Reservation already made")

        # A driver must not reserve a seat on their own route
        if route.driver.passenger_id == payload.passenger_id:
            raise HTTPException(status_code=403, detail="You cannot reserve a seat on your own route")

        # Check available seats
        current_count = Reservations.select().where(Reservations.route_id == payload.route_id).count()
        if current_count >= route.seats:
            raise HTTPException(status_code=400, detail="No more seats available")

        # Check that route has not yet started
        if datetime.now() > route.departure_time:
            raise HTTPException(status_code=400, detail="Route already started")

        # Time-conflict check: reject if new route overlaps an existing reservation
        existing_reservations = (
            Reservations.select(Reservations, Routes)
            .join(Routes, on=(Reservations.route_id == Routes.id))
            .where(Reservations.passenger_id == payload.passenger_id)
        )

        for existing in existing_reservations:
            existing_route = existing.route_id
            if existing_route.destination_time <= datetime.now():
                continue
            if (route.departure_time < existing_route.destination_time and
                    route.destination_time > existing_route.departure_time):
                raise HTTPException(
                    status_code=409,
                    detail=(
                        f"Reservation conflicts with an existing one: "
                        f"{existing_route.departure_place} -> {existing_route.destination_place} "
                        f"({existing_route.departure_time.strftime('%d %b %Y %H:%M')} - "
                        f"{existing_route.destination_time.strftime('%H:%M')})"
                    )
                )

        reservation = Reservations.create(**payload.model_dump())
        return buildReservationOut(reservation)

    except IntegrityError:
        raise HTTPException(status_code=409, detail="Reservation already exists")


# -------------------------------------------------------------------------
# ------------------------------- DELETE ----------------------------------
# -------------------------------------------------------------------------

def deleteReservations(params: ReservationsDelete) -> int:
    route = Routes.get_or_none(Routes.id == params.route_id)
    if not route:
        raise HTTPException(status_code=404, detail="Route in this reservation does not exist")

    if datetime.now() > route.departure_time:
        raise HTTPException(status_code=400, detail="Cannot delete reservation, route already started")

    query = Reservations.delete().where(Reservations.route_id == params.route_id)
    if params.passenger_id is not None:
        query = query.where(Reservations.passenger_id == params.passenger_id)

    deleted = query.execute()
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Reservation not found")

    return deleted
