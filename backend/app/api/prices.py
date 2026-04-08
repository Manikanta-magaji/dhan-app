import csv
import io

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Price, User
from app.schemas import PriceCreate, PriceResponse
from app.api.auth import get_current_user

router = APIRouter()


@router.post("", response_model=PriceResponse, status_code=status.HTTP_201_CREATED)
async def create_price(
    data: PriceCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    price = Price(
        symbol=data.symbol.upper(),
        date=data.date,
        price=data.price,
        source=data.source,
    )
    db.add(price)
    await db.commit()
    await db.refresh(price)
    return price


@router.post("/import")
async def import_prices(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Only CSV files are supported"
        )
    content = await file.read()
    text = content.decode("utf-8")
    reader = csv.DictReader(io.StringIO(text))

    count = 0
    for row in reader:
        symbol = row.get("symbol", "").strip().upper()
        date_str = row.get("date", "").strip()
        price_str = row.get("price", "").strip()
        if not symbol or not date_str or not price_str:
            continue
        price = Price(
            symbol=symbol,
            date=date_str,
            price=float(price_str),
            source="csv_import",
        )
        db.add(price)
        count += 1

    await db.commit()
    return {"imported": count}


@router.get("/{symbol}/latest", response_model=PriceResponse)
async def get_latest_price(
    symbol: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Price)
        .where(Price.symbol == symbol.upper())
        .order_by(Price.date.desc())
        .limit(1)
    )
    price = result.scalar_one_or_none()
    if price is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No price found for symbol")
    return price
