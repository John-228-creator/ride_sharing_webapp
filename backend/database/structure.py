from peewee import (Model, CharField, AutoField, IntegerField, ForeignKeyField, Check, DateField, CompositeKey, 
        DateTimeField, BlobField, FloatField, TextField, BooleanField)
from datetime import datetime
from database.connection import db


class MediumBlobField(BlobField):
    field_type = 'MEDIUMBLOB'

class MediumTextField(TextField):
    field_type = 'MEDIUMTEXT'


class BaseModel(Model):
    created_at = DateTimeField(default=datetime.now)
    updated_at = DateTimeField(null=True)

    def save(self, *args, **kwargs):
        self.updated_at = datetime.now()
        return super().save(*args, **kwargs)

    class Meta:
        database = db


# --------------------------------------------------------------------------------------
# ---------------------------------------- USERS ---------------------------------------
# --------------------------------------------------------------------------------------

class Passenger(BaseModel):
    id = AutoField()

    email = CharField(null=False, unique=True, max_length=255)
    password = CharField(null=False)

    first_name = CharField(null=False, max_length=50)
    last_name = CharField(null=False, max_length=50)

    birth_date = DateField(null=False)

    phone_number = CharField(
        null=False,
        max_length=20,
        constraints=[
            Check("phone_number REGEXP '^(\\\\+[1-9][0-9]*|0[1-9][0-9]*)$'")
        ]
    )

    profile_picture = MediumBlobField(null=True)


class Driver(BaseModel):
    id = AutoField()
    passenger = ForeignKeyField( Passenger, unique=True, on_delete='CASCADE' )
    car_model = CharField(null=False, max_length=100)
    car_color = CharField(null=True, max_length=50)


class Ratings(BaseModel):
    id = AutoField()

    driver = ForeignKeyField(
        Driver,
        backref='ratings',
        on_delete='CASCADE',
        index=True
    )

    passenger = ForeignKeyField(Passenger, backref='given_ratings', on_delete='CASCADE')

    rating = IntegerField(null=False, constraints=[Check("rating >= 1 AND rating <= 5")])

    description = CharField(null=True, max_length=255)

    class Meta:
        indexes = (
            ( ("driver", "passenger"), True ),
        )


# --------------------------------------------------------------------------------------
# -------------------------------------- ROUTES ----------------------------------------
# --------------------------------------------------------------------------------------

class Routes(BaseModel):
    id = AutoField()

    driver = ForeignKeyField(
        Driver,
        backref='routes',
        on_delete='CASCADE'
    )

    departure_place = CharField(null=False, max_length=500, index=True)
    destination_place = CharField(null=False, max_length=500, index=True)

    departure_time = DateTimeField()
    destination_time = DateTimeField(
        constraints=[Check("destination_time > departure_time")]
    )

    seats = IntegerField(null=False, constraints=[Check("seats >= 1")])

    departure_lat   = FloatField(null=True)
    departure_lng   = FloatField(null=True)
    destination_lat = FloatField(null=True)
    destination_lng = FloatField(null=True)

    # GeoJSON LineString coordinates for the selected road path
    route_path = MediumTextField(null=True)


class Reservations(BaseModel):
    route_id = ForeignKeyField(Routes, on_delete='CASCADE', backref='reservations')
    passenger_id = ForeignKeyField(Passenger, on_delete='CASCADE', backref='reservations')

    class Meta:
        primary_key = CompositeKey('route_id', 'passenger_id')


# --------------------------------------------------------------------------------------
# --------------------------------------- CHAT -----------------------------------------
# --------------------------------------------------------------------------------------

class Message(Model):
    id        = AutoField()
    sender    = ForeignKeyField(Passenger, backref='sent_messages',     on_delete='CASCADE', index=True)
    receiver  = ForeignKeyField(Passenger, backref='received_messages', on_delete='CASCADE', index=True)
    content   = TextField(null=False)
    timestamp = DateTimeField(default=datetime.now, index=True)
    is_read   = BooleanField(default=False)

    class Meta:
        database   = db
        table_name = 'message'