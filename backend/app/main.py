from contextlib import asynccontextmanager

import bcrypt
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from app.config import settings
from app.database import init_db, async_session
from app.models import User


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await create_default_admin()
    yield


async def create_default_admin():
    async with async_session() as session:
        result = await session.execute(select(User).limit(1))
        if result.scalar_one_or_none() is None:
            hashed = bcrypt.hashpw(
                settings.admin_password.encode("utf-8"), bcrypt.gensalt()
            )
            user = User(
                username=settings.admin_username,
                password_hash=hashed.decode("utf-8"),
            )
            session.add(user)
            await session.commit()


app = FastAPI(title="Dhan Personal Wealth Tracker", lifespan=lifespan)

origins = [o.strip() for o in settings.cors_origins.split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.api import auth, persons, assets, transactions, holdings, analytics, prices  # noqa: E402

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(persons.router, prefix="/api/persons", tags=["persons"])
app.include_router(assets.router, prefix="/api/assets", tags=["assets"])
app.include_router(transactions.router, prefix="/api/transactions", tags=["transactions"])
app.include_router(holdings.router, prefix="/api", tags=["holdings"])
app.include_router(prices.router, prefix="/api/prices", tags=["prices"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])


@app.get("/api/health")
async def health():
    return {"status": "ok"}
