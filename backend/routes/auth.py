from fastapi import APIRouter
from authorization.auth import login, validate, invalidate
from authorization.pydantic_models import Login, LoginOut, Validate, ValidateOut, Invalidate, InvalidateOut

router = APIRouter()

@router.post("/login", response_model=LoginOut)
def login_user(payload: Login):
    return login(payload)

@router.post("/validate", response_model=ValidateOut)
def validate_token(payload: Validate):
    return validate(payload)

@router.post("/invalidate", response_model=InvalidateOut)
def invalidate_token(payload: Invalidate):
    return invalidate(payload)
