from datetime import datetime
from typing import List
from fastapi import HTTPException
from peewee import DoesNotExist, IntegrityError, SQL

from database.structure import Routes, Driver
from database.pydantic_models import RoutesCreate, RoutesUpdate, RoutesQuery, RoutesOut


# -------------------------------------------------------------------------
# ------------------------------- GET -------------------------------------
# -------------------------------------------------------------------------

def getRoutesById(id: int) -> RoutesOut:
    try:
        route = Routes.get_by_id(id)
        return RoutesOut.model_validate(route)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Routes not found")


def getRoutes(params: RoutesQuery) -> List[RoutesOut]:
    query = Routes.select()
    radius = params.radius_km or 30.0

    if params.id is not None:
        query = query.where(Routes.id == params.id)
    if params.driver_id is not None:
        query = query.where(Routes.driver == params.driver_id)

    # ---------------------- Departure location ------------------------
    if params.departure_lat is not None and params.departure_lng is not None:
        query = query.where(Routes.departure_lat.is_null(False))
        query = query.where(_haversine_where(
            "departure_lat", "departure_lng",
            params.departure_lat, params.departure_lng, radius,
        ))
    elif params.departure_place is not None:
        query = query.where(Routes.departure_place.contains(params.departure_place))

    # -------------------------- Destination location --------------------------
    if params.destination_lat is not None and params.destination_lng is not None:
        query = query.where(Routes.destination_lat.is_null(False))
        query = query.where(_haversine_where(
            "destination_lat", "destination_lng",
            params.destination_lat, params.destination_lng, radius,
        ))
    elif params.destination_place is not None:
        query = query.where(Routes.destination_place.contains(params.destination_place))

    # -------------------------------- Time filter --------------------------------
    now = datetime.now()
    if params.include_past:
        query = query.where(Routes.departure_time <= now)
    else:
        if params.departure_time_from is not None:
            query = query.where(Routes.departure_time >= params.departure_time_from)
        else:
            query = query.where(Routes.departure_time > now)

        if params.departure_time_to is not None:
            query = query.where(Routes.departure_time <= params.departure_time_to)

    if params.seats is not None:
        query = query.where(Routes.seats >= params.seats)

    return [RoutesOut.model_validate(route) for route in query]


# -------------------------------------------------------------------------
# --------------------------------- POST ----------------------------------
# -------------------------------------------------------------------------

def createRoutes(payload: RoutesCreate) -> RoutesOut:
    if not Driver.get_or_none(payload.driver_id):
        raise HTTPException(status_code=404, detail="Driver not found")

    if datetime.now() > payload.departure_time:
        raise HTTPException(status_code=400, detail="Cannot post a route that already departed")
    try:
        route = Routes.create(**payload.model_dump())
        return RoutesOut.model_validate(route)
    except IntegrityError:
        raise HTTPException(status_code=409, detail="Route already exists")


# -------------------------------------------------------------------------
# ------------------------------- PATCH -----------------------------------
# -------------------------------------------------------------------------

def updateRoutes(id: int, payload: RoutesUpdate, driver_id: int) -> RoutesOut:
    try:
        route = Routes.get(Routes.id == id)
    except DoesNotExist:
        raise HTTPException(status_code=404, detail="Route not found")

    if route.driver_id != driver_id:
        raise HTTPException(status_code=403, detail="You can only update your own routes")

    if route.reservations.exists():
        raise HTTPException(status_code=400, detail="Cannot update route with existing reservations")

    if datetime.now() > route.departure_time:
        raise HTTPException(status_code=400, detail="Cannot update a route that already departed")

    data = payload.model_dump(exclude_unset=True)
    if not data:
        raise HTTPException(status_code=422, detail="No fields to update")

    for field, value in data.items():
        setattr(route, field, value)

    try:
        route.save()
    except IntegrityError:
        raise HTTPException(status_code=409, detail="Conflict updating route")

    return RoutesOut.model_validate(route)


# -------------------------------------------------------------------------
# -------------------------------- DELETE ---------------------------------
# -------------------------------------------------------------------------

def deleteRoutes(route_id: int, driver_id: int) -> int:
    route = Routes.get_or_none(Routes.id == route_id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    if route.driver_id != driver_id:
        raise HTTPException(status_code=403, detail="You can only delete your own routes")

    if route.reservations.exists():
        raise HTTPException(status_code=400, detail="Cannot delete route with existing reservations")

    deleted = Routes.delete().where(Routes.id == route_id).execute()
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Route not found")

    return deleted


# ------------------------------------------------------------------------------------------------
# ------------------------------------- MISCELLANEOUS --------------------------------------------
# ------------------------------------------------------------------------------------------------

# -------------------------------------------------------------------------
# --------------------- Place label autocomplete --------------------------
# -------------------------------------------------------------------------

def getPlaceSuggestions(q: str, field: str) -> List[str]:
    """
    Return up to 8 distinct place labels from existing routes whose
    departure_place or destination_place contains the query string.
    """
    if field not in ("departure", "destination"):
        raise HTTPException(status_code=422, detail="field must be 'departure' or 'destination'")

    col = Routes.departure_place if field == "departure" else Routes.destination_place

    rows = ( Routes.select(col).where(col.contains(q)).tuples().distinct().limit(8) )
    return [row[0] for row in rows]


# -------------------------------------------------------------------------
# ------------------------ Haversine helper -------------------------------
# -------------------------------------------------------------------------

def _haversine_where(lat_col: str, lng_col: str, lat: float, lng: float, radius_km: float):
    """
    Returns a raw parameterised SQL expression for Peewee .where() that is
    true when the row's (lat_col, lng_col) is within radius_km of (lat, lng).
    """
    sql = (
        f"(6371 * 2 * ASIN(SQRT("
        f"  POWER(SIN(RADIANS(({lat_col} - %s) / 2)), 2) +"
        f"  COS(RADIANS(%s)) * COS(RADIANS({lat_col})) *"
        f"  POWER(SIN(RADIANS(({lng_col} - %s) / 2)), 2)"
        f"))) <= %s"
    )
    return SQL(sql, [lat, lat, lng, radius_km])
