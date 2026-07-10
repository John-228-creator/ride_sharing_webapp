from typing import List
from fastapi import APIRouter, Depends, HTTPException

from authorization.auth import require_passenger, require_driver

from database.structure import Passenger, Driver
from database.functions.routes.routes import (
    getRoutes, getRoutesById, getPlaceSuggestions, createRoutes, updateRoutes, deleteRoutes
)
from database.pydantic_models import Response, RoutesOut, RoutesCreate, RoutesUpdate, RoutesQuery

from utils import ok, fail


router = APIRouter(prefix="/routes")


# ---------------------------------------------------------------
# -------------------------- GET --------------------------------
# ---------------------------------------------------------------

@router.get("", response_model=Response[List[RoutesOut]])
async def get_routes(
    params: RoutesQuery = Depends(),
    _: Passenger = Depends(require_passenger),
):
    data = getRoutes(params)
    if data is not None:
        msg = "Route(s) retrieved successfully" if len(data) > 0 else "No route found"
        return ok(data, msg)
    return fail("Failed to get route(s)")


@router.get("/suggestions", response_model=Response[List[str]])
async def place_suggestions(
    q: str = "",
    field: str = "departure",
    _: Passenger = Depends(require_passenger),
):
    """Typeahead: distinct place labels from existing routes containing the query."""
    if len(q.strip()) < 2:
        return ok([], "Query too short")
    data = getPlaceSuggestions(q.strip(), field)
    return ok(data, f"{len(data)} suggestion(s)")


@router.get("/{id}", response_model=Response[RoutesOut])
async def get_route(id: int, _: Passenger = Depends(require_passenger)):
    data = getRoutesById(id)
    return ok(data, "Route retrieved successfully") if data else fail("Route not found")


# ---------------------------------------------------------------
# -------------------------- POST -------------------------------
# ---------------------------------------------------------------

@router.post("", response_model=Response[RoutesOut])
async def create_route(payload: RoutesCreate, driver: Driver = Depends(require_driver)):
    if driver.id != payload.driver_id:
        raise HTTPException(status_code=403, detail="You can only create routes as yourself")
    route = createRoutes(payload)
    return ok(route, "Route created successfully") if route else fail("Route not created")


# ---------------------------------------------------------------
# ------------------------- PATCH -------------------------------
# ---------------------------------------------------------------

@router.patch("/{id}", response_model=Response[RoutesOut])
async def update_route(id: int, payload: RoutesUpdate, driver: Driver = Depends(require_driver)):
    route = updateRoutes(id, payload, driver.id)
    return ok(route, "Route updated successfully") if route else fail("Route not updated")


# ---------------------------------------------------------------
# -------------------------- DELETE -----------------------------
# ---------------------------------------------------------------

@router.delete("/{id}", response_model=Response[int])
async def delete_route(id: int, driver: Driver = Depends(require_driver)):
    deleted = deleteRoutes(id, driver.id)
    if deleted is not None and deleted > 0:
        return ok(deleted, "Route deleted successfully")
    return fail("Route not found")
