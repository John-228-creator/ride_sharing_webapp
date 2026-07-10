from typing import Optional
from pydantic import BaseModel, Field, EmailStr


# --------------- Login ----------------

class Login(BaseModel):
    email: str = Field(...)
    password: str = Field(...)

class LoginOut(BaseModel):
    success: bool = Field(...)
    message: str = Field(...)

# -------------- Validate ---------------

class Validate(BaseModel):
    token: str = Field(...)

class ValidateOut(BaseModel):
    success: bool = Field(...)
    message: str = Field(...)

# ------------- Invalidate --------------

class InvalidateOut(BaseModel):
    success: bool = Field(...)

# --------------- Me --------------------

class MeOut(BaseModel):
    email: EmailStr = Field(...)
    id: int = Field(...)
    passenger_id: int = Field(...)
    role: str = Field(...)



# ---------------------------------------------------
# ------------ Payload jwt token models -------------
# ---------------------------------------------------

class JwtTokenPayload(BaseModel):
    email: EmailStr = Field(...)
    id: int = Field(...)
    role: str = Field(...)
    exp: int = Field(...)

    passenger_id: Optional[int] = None

    @property
    def effective_passenger_id(self) -> int:
        return self.passenger_id if self.passenger_id is not None else self.id