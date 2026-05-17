from fastapi import HTTPException
from database.pydantic_models import *
from database.structure import Ratings, Driver, Passenger, Reservations, Routes
from peewee import IntegrityError, DoesNotExist
from typing import List


# -------------------------------------------------------------------------
# ------------------------------ HELPER -----------------------------------
# -------------------------------------------------------------------------

def buildRatingOut(rating: Ratings) -> RatingsOut:
    return RatingsOut.model_validate({
        "id": rating.id,
        "driver_id": rating.driver.id,
        "passenger_id": rating.passenger.id,
        "rating": rating.rating,
        "description": rating.description
    })

# -------------------------------------------------------------------------
# -------------------------------- GET ------------------------------------
# -------------------------------------------------------------------------

def getRatingsById(id: int) -> RatingsOut:
    try:
        ratings = Ratings.get_by_id(id)
        return buildRatingOut(ratings)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Ratings not found")


def getRatings(params: RatingsQuery) -> List[RatingsOut]:
    query = Ratings.select()

    if params.driver_id is not None:
        query = query.where(Ratings.driver == params.driver_id)
    if params.passenger_id is not None:
        query = query.where(Ratings.passenger == params.passenger_id)
    if params.rating is not None:
        query = query.where(Ratings.rating == params.rating)

    return [buildRatingOut(ratings) for ratings in query]


# -------------------------------------------------------------------------
# -------------------------------- POST -----------------------------------
# -------------------------------------------------------------------------

def createRatings(payload: RatingsCreate) -> RatingsOut:
    # Get driver
    driver = Driver.get_or_none(Driver.id == payload.driver_id)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")

    # Get passenger
    passenger = Passenger.get_or_none(Passenger.id == payload.passenger_id)
    if not passenger:
        raise HTTPException(status_code=404, detail="Passenger not found")

    # Prevent self-rating
    if driver.passenger_id == payload.passenger_id:
        raise HTTPException(status_code=403, detail="Cannot rate yourself")

    # Prevent duplicate rating
    existing = Ratings.get_or_none(
        (Ratings.driver == driver.id) &
        (Ratings.passenger == payload.passenger_id)
    )
    if existing:
        raise HTTPException(status_code=409, detail="Already rated this driver")

    # Prevent unrelated passengers to rate a driver they didn't travel with
    traveled_together = ( Reservations.select()
        .join(Routes, on=(Reservations.route_id == Routes.id))
        .where(
            (Routes.driver_id == driver.id)
            &
            (Reservations.passenger_id == payload.passenger_id)
            &
            (Routes.destination_time < datetime.now())
        ).exists()
    )

    if not traveled_together:
        raise HTTPException(status_code=403, detail="Cannot rate a driver you did not travel with")

    try:
        rating = Ratings.create(
            driver=driver,
            passenger=payload.passenger_id,
            rating=payload.rating,
            description=payload.description
        )
        return buildRatingOut(rating)

    except IntegrityError:
        raise HTTPException(status_code=409, detail="Conflict creating rating")


# -------------------------------------------------------------------------
# ------------------------------- PATCH -----------------------------------
# -------------------------------------------------------------------------

def updateRatings(id: int, payload: RatingsUpdate) -> RatingsOut:
    try:
        rating = Ratings.get_by_id(id)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Ratings not found")

    data = payload.model_dump(exclude_unset=True)

    if not data:
        return buildRatingOut(rating)

    for field, value in data.items():
        setattr(rating, field, value)

    try:
        rating.save()
    except IntegrityError:
        raise HTTPException(status_code=409, detail="Conflict updating ratings")

    return buildRatingOut(rating)


# -------------------------------------------------------------------------
# ------------------------------ DELETE -----------------------------------
# -------------------------------------------------------------------------

def deleteRatings(id: int) -> int:
    deleted = Ratings.delete().where(Ratings.id == id).execute()
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Ratings not found")

    return deleted