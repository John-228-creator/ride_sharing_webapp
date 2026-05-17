from datetime import date
from fastapi import Form, UploadFile, File, Depends
from typing import Optional
from pydantic import EmailStr
from database.pydantic_models import PassengerCreate, DriverCreate, PassengerUpdate, DriverUpdate


async def passenger_form_create(
    email: EmailStr = Form(...),
    password: str = Form(...),
    first_name: str = Form(...),
    last_name: str = Form(...),
    birth_date: date = Form(...),
    phone_number: str = Form(...),
    profile_picture: Optional[UploadFile] = File(None),
) -> PassengerCreate:

    picture_bytes = await profile_picture.read() if profile_picture else None

    return PassengerCreate(
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name,
        birth_date=birth_date,
        phone_number=phone_number,
        profile_picture=picture_bytes,
    )


async def driver_form_create(
    passenger: PassengerCreate = Depends(passenger_form_create),
    car_model: str = Form(...),
    car_color: Optional[str] = Form(None)
) -> DriverCreate:
    return DriverCreate(**passenger.model_dump(), car_model=car_model, car_color=car_color)


async def passenger_form_update(
    password: Optional[str] = Form(None),
    first_name: Optional[str] = Form(None),
    last_name: Optional[str] = Form(None),
    birth_date: Optional[date] = Form(None),
    phone_number: Optional[str] = Form(None),
    clear_picture: Optional[str] = Form(None),
    profile_picture: Optional[UploadFile] = File(None),
) -> PassengerUpdate:

    picture_bytes = await profile_picture.read() if profile_picture else None

    # Build only the fields that were actually provided.
    # Passing profile_picture=None into PassengerUpdate marks it as explicitly
    # set, so model_dump(exclude_unset=True) includes it and the DB writes NULL.
    data: dict[str, object] = {k: v for k, v in {
        "password":     password,
        "first_name":   first_name,
        "last_name":    last_name,
        "birth_date":   birth_date,
        "phone_number": phone_number,
    }.items() if v is not None}

    if clear_picture == "1":
        data["profile_picture"] = None
    elif picture_bytes:
        data["profile_picture"] = picture_bytes

    return PassengerUpdate(**data)


async def driver_form_update(
    passenger: PassengerUpdate = Depends(passenger_form_update),
    car_model: Optional[str] = Form(None),
    car_color: Optional[str] = Form(None)
) -> DriverUpdate:

    data = passenger.model_dump(exclude_unset=True)

    if car_model is not None:
        data["car_model"] = car_model
    if car_color is not None:
        data["car_color"] = car_color

    return DriverUpdate(**data)