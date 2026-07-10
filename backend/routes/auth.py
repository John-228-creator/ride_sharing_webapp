from fastapi import APIRouter, Response,Depends
from fastapi.params import Cookie

from authorization.auth import login, invalidate
from authorization.pydantic_models import Login, LoginOut, InvalidateOut, MeOut
from authorization.auth import get_me


router = APIRouter()


@router.post("/login", response_model=LoginOut)
def login_user(payload: Login, response: Response) -> LoginOut:
    return login(payload=payload, response=response)

@router.post("/invalidate", response_model=InvalidateOut)
def invalidate_token(response: Response, access_token: str = Cookie(None)):
    return invalidate(response=response, access_token=access_token)

@router.get("/me", response_model=MeOut)
def me(data: MeOut = Depends(get_me)):
    return data
