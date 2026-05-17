from typing import Optional
from pydantic import BaseModel, Field, EmailStr


# --------------- Login ----------------

class Login(BaseModel):
    email: str = Field(...)
    password: str = Field(...)

class LoginOut(BaseModel):
    success: bool = Field(...)
    message: str = Field(...)
    token: str = Field(...)

# -------------- Validate ---------------

class Validate(BaseModel):
    token: str = Field(...)

class ValidateOut(BaseModel):
    success: bool = Field(...)
    message: str = Field(...)

# ------------- Invalidate --------------

class Invalidate(BaseModel):
    token: str = Field(...)

class InvalidateOut(BaseModel):
    success: bool = Field(...)

# ---------------------------------------

# ---------------------------------------------------
# ------------ Payload jwt token models -------------
# ---------------------------------------------------

class JwtTokenPayload(BaseModel):
    email: EmailStr = Field(...)
    id: int = Field(...)
    role: str = Field(...)
    exp: int = Field(...)

    # Present in every token minted after this fix.
    # - passenger token: passenger_id == id  (both are Passenger PK)
    # - driver token:    passenger_id != id  (id = Driver PK, passenger_id = Passenger PK)
    # - legacy token:    None   fall back to id (only passengers had legacy tokens)
    passenger_id: Optional[int] = None

    @property
    def effective_passenger_id(self) -> int:
        """The Passenger table PK for this user, regardless of role."""
        return self.passenger_id if self.passenger_id is not None else self.id