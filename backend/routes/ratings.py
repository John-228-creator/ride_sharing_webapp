from fastapi import APIRouter, Depends

from authorization.auth import require_passenger
from database.functions.users.ratings import *
from database.pydantic_models import *
from utils import ok, fail

router = APIRouter(prefix="/ratings")


# ---------------------------------------------------------------
# ------------------------- GET ---------------------------------
# ---------------------------------------------------------------

@router.get("", response_model=Response[List[RatingsOut]])
async def get_ratings(
    params: RatingsQuery = Depends(),
    _: Passenger = Depends(require_passenger),
):
    data = getRatings(params)
    msg  = "Rating(s) retrieved successfully" if data and len(data) > 0 else "No rating found"
    return ok(data, msg)


@router.get("/{id}", response_model=Response[RatingsOut])
async def get_rating(id: int, _: Passenger = Depends(require_passenger)):
    data = getRatingsById(id)
    return ok(data, "Rating retrieved successfully") if data else fail("Rating not found")


# ---------------------------------------------------------------
# -------------------------- POST -------------------------------
# ---------------------------------------------------------------

@router.post("", response_model=Response[RatingsOut])
async def create_rating(payload: RatingsCreate, passenger: Passenger = Depends(require_passenger)):
    if passenger.id != payload.passenger_id:
        raise HTTPException(status_code=403, detail="You can only post ratings as yourself")
    rating = createRatings(payload)
    return ok(rating, "Rating created successfully") if rating else fail("Rating not created")


# ---------------------------------------------------------------
# --------------------------- PATCH -----------------------------
# ---------------------------------------------------------------

@router.patch("/{id}", response_model=Response[RatingsOut])
async def update_rating(
    id: int,
    payload: RatingsUpdate,
    passenger: Passenger = Depends(require_passenger),
):
    try:
        rating = Ratings.get_by_id(id)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Rating not found")

    if rating.passenger_id != passenger.id:
        raise HTTPException(status_code=403, detail="You can only update your own ratings")

    updated = updateRatings(id, payload)
    return ok(updated, "Rating updated successfully") if updated else fail("Rating not updated")


# ---------------------------------------------------------------
# -------------------------- DELETE -----------------------------
# ---------------------------------------------------------------

@router.delete("/{id}", response_model=Response[int])
async def delete_rating(id: int, passenger: Passenger = Depends(require_passenger)):
    try:
        rating = Ratings.get_by_id(id)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Rating not found")

    if rating.passenger_id != passenger.id:
        raise HTTPException(status_code=403, detail="You can only delete your own ratings")

    deleted = deleteRatings(id)
    if deleted is not None and deleted > 0:
        return ok(deleted, "Rating deleted successfully")
    return fail("Rating not found")
