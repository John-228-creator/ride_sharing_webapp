from contextlib import asynccontextmanager
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database.connection import start_db, close_db, db
from routes import passengers, drivers, ratings, routes, reservations, auth, messages


@asynccontextmanager
async def lifespan(app: FastAPI):
    start_db()
    yield
    close_db()


app = FastAPI(lifespan=lifespan)

# --------- CORS setup for all origins ---------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(passengers.router)
app.include_router(drivers.router)
app.include_router(ratings.router)
app.include_router(routes.router)
app.include_router(reservations.router)
app.include_router(auth.router)
app.include_router(messages.router)


if __name__ == "__main__":
    if db.is_closed():
        db.connect()
    uvicorn.run(app, host="0.0.0.0", port=8000)
