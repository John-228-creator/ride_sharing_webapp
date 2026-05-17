import base64
from datetime import date, datetime
from pydantic import BaseModel, Field, EmailStr, computed_field, model_validator, field_validator
from typing import Optional, TypeVar, Generic

# --------------------------------------------------
class PassengerCreate(BaseModel):
    email: EmailStr = Field(...)
    password: str = Field(...)
    first_name: str = Field(...)
    last_name: str = Field(...)
    birth_date: date = Field(...)
    phone_number: str = Field(...)
    profile_picture: Optional[bytes] = None

# --------------------------------------------------

class PassengerOut(BaseModel):
    id: int
    email: EmailStr
    first_name: str
    last_name: str
    birth_date: date
    phone_number: str
    profile_picture: Optional[str] = None

    model_config = {"from_attributes": True}

    @field_validator("profile_picture", mode="before")
    @classmethod
    def encode_picture(cls, v):
        if isinstance(v, (bytes, memoryview)):
            return base64.b64encode(bytes(v)).decode("utf-8")
        return v

    @computed_field
    @property
    def age(self) -> int:
        today = date.today()
        return today.year - self.birth_date.year - (
            (today.month, today.day) < (self.birth_date.month, self.birth_date.day)
        )

# --------------------------------------------------

class PassengerQuery(BaseModel):
    id: Optional[int] = None
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None

# --------------------------------------------------

class PassengerUpdate(BaseModel):
    password: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    birth_date: Optional[date] = None
    phone_number: Optional[str] = None
    profile_picture: Optional[bytes] = None

# --------------------------------------------------
# ----- Driver models inheriting from passenger ----
# --------------------------------------------------

class DriverCreate(PassengerCreate):
    car_model: str = Field(...)
    car_color: Optional[str] = None

class DriverCreateFromPassenger(BaseModel):
    passenger_id: int = Field(...)
    car_model: str = Field(...)
    car_color: Optional[str] = None

# --------------------------------------------------

class DriverOut(PassengerOut):
    driver_id: int
    car_model: str
    car_color: Optional[str]

# --------------------------------------------------

class DriverQuery(PassengerQuery):
    car_model: Optional[str] = None

# --------------------------------------------------

class DriverUpdate(PassengerUpdate):
    car_model: Optional[str] = None
    car_color: Optional[str] = None

# --------------------------------------------------
# --------------------- Ratings --------------------
# --------------------------------------------------

class RatingsCreate(BaseModel):
    driver_id: int = Field(...)
    passenger_id: int = Field(...)
    rating: int = Field(..., ge=1, le=5)
    description: Optional[str] = Field(None, max_length=255)

# --------------------------------------------------

class RatingsOut(BaseModel):
    id: int
    driver_id: int
    passenger_id: int
    rating: int
    description: Optional[str]

    model_config = {"from_attributes": True}

# --------------------------------------------------

class RatingsUpdate(BaseModel):
    rating: Optional[int] = Field(None, ge=1, le=5)
    description: Optional[str] = Field(None, max_length=255)

# --------------------------------------------------

class RatingsQuery(BaseModel):
    driver_id: Optional[int] = None
    passenger_id: Optional[int] = None
    rating: Optional[int] = Field(None, ge=1, le=5)


# --------------------------------------------------
# --------- Generic response wrapper ---------------
# --------------------------------------------------

T = TypeVar("T")

class Response(BaseModel, Generic[T]):
    success: bool
    message: str
    data: Optional[T]


# --------------------------------------------------
# ---------------------- Routes --------------------
# --------------------------------------------------

class RoutesCreate(BaseModel):
    driver_id: int = Field(...)

    departure_place: str = Field(...)
    destination_place: str = Field(...)

    departure_lat:   Optional[float] = None
    departure_lng:   Optional[float] = None
    destination_lat: Optional[float] = None
    destination_lng: Optional[float] = None

    departure_time: datetime = Field(...)
    destination_time: datetime = Field(...)

    seats: int = Field(...)

    # GeoJSON coords [[lng,lat],...] serialised as JSON string
    route_path: Optional[str] = None

    @model_validator(mode="after")
    def validate_times(self):
        if self.destination_time <= self.departure_time:
            raise ValueError("destination_time must be after departure_time")
        return self

# --------------------------------------------------

class RoutesOut(BaseModel):
    id: int
    driver_id: int

    departure_place: str
    destination_place: str

    departure_lat:   Optional[float] = None
    departure_lng:   Optional[float] = None
    destination_lat: Optional[float] = None
    destination_lng: Optional[float] = None

    departure_time: datetime
    destination_time: datetime

    seats: int
    route_path: Optional[str] = None

    model_config = {"from_attributes": True}

# --------------------------------------------------

class RoutesUpdate(BaseModel):
    departure_place: Optional[str] = None
    destination_place: Optional[str] = None

    departure_lat:   Optional[float] = None
    departure_lng:   Optional[float] = None
    destination_lat: Optional[float] = None
    destination_lng: Optional[float] = None

    departure_time: Optional[datetime] = None
    destination_time: Optional[datetime] = None

    seats: Optional[int] = None
    # GeoJSON coords [[lng,lat],...] must be here so editing a route can update its path
    route_path: Optional[str] = None

# --------------------------------------------------

class RoutesQuery(BaseModel):
    id: Optional[int] = None
    driver_id: Optional[int] = None

    departure_place: Optional[str] = None
    destination_place: Optional[str] = None

    departure_time_from: Optional[datetime] = None
    departure_time_to:   Optional[datetime] = None

    include_past: bool = False

    seats: Optional[int] = None
    route_path: Optional[str] = None

    departure_lat:   Optional[float] = None
    departure_lng:   Optional[float] = None
    destination_lat: Optional[float] = None
    destination_lng: Optional[float] = None
    radius_km:       Optional[float] = 30.0


# --------------------------------------------------
# ------------------ Reservations ------------------
# --------------------------------------------------

class ReservationsCreate(BaseModel):
    route_id: int = Field(...)
    passenger_id: int = Field(...)

# --------------------------------------------------

class ReservationsOut(BaseModel):
    route_id: int
    passenger_id: int

    model_config = {"from_attributes": True}

# --------------------------------------------------

class ReservationsQuery(BaseModel):
    route_id: Optional[int] = None
    passenger_id: Optional[int] = None

# --------------------------------------------------

class ReservationsDelete(BaseModel):
    route_id: int = Field(...)
    passenger_id: Optional[int] = None


# --------------------------------------------------
# ---------------------- Chat ----------------------
# --------------------------------------------------

class MessageOut(BaseModel):
    id:          int
    sender_id:   int
    receiver_id: int
    content:     str
    timestamp:   datetime
    is_read:     bool

    model_config = {"from_attributes": True}


class ConversationOut(BaseModel):
    """Summary row for the conversations list."""
    other_user_id:   int
    first_name:      str
    last_name:       str
    email:           str
    profile_picture: Optional[str] = None
    last_message:    str
    last_timestamp:  datetime
    unread_count:    int


# --------------------------------------------------
# -------------------- Messages --------------------
# --------------------------------------------------

class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)

