from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Asset, Holding, Price, User
from app.schemas import HoldingResponse
from app.api.auth import get_current_user

router = APIRouter()


@router.get("/assets/{asset_id}/holdings", response_model=list[HoldingResponse])
async def list_holdings(
    asset_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    asset_result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = asset_result.scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found")
    if asset.type not in ("equity_account", "mutual_fund_account"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Holdings are only available for equity/mutual fund accounts",
        )

    result = await db.execute(select(Holding).where(Holding.asset_id == asset_id))
    holdings = result.scalars().all()

    response = []
    for h in holdings:
        latest_price = await _get_latest_price(db, h.symbol)
        price_val = latest_price if latest_price is not None else h.avg_price
        market_value = round(h.quantity * price_val, 2)
        unrealized_gain = round((price_val - h.avg_price) * h.quantity, 2)
        response.append(
            HoldingResponse(
                id=h.id,
                asset_id=h.asset_id,
                symbol=h.symbol,
                quantity=h.quantity,
                avg_price=h.avg_price,
                latest_price=latest_price,
                market_value=market_value,
                unrealized_gain=unrealized_gain,
            )
        )
    return response


async def update_holding_from_transaction(
    db: AsyncSession, asset_id: int, symbol: str, quantity: float, price: float, is_buy: bool
):
    """Update holdings based on buy/sell transaction."""
    result = await db.execute(
        select(Holding).where(Holding.asset_id == asset_id, Holding.symbol == symbol)
    )
    holding = result.scalar_one_or_none()

    if is_buy:
        if holding is None:
            holding = Holding(
                asset_id=asset_id,
                symbol=symbol,
                quantity=quantity,
                avg_price=price,
            )
            db.add(holding)
        else:
            total_cost = (holding.avg_price * holding.quantity) + (price * quantity)
            holding.quantity += quantity
            holding.avg_price = round(total_cost / holding.quantity, 2) if holding.quantity > 0 else 0
    else:
        # sell
        if holding is None:
            raise ValueError(f"No holding found for symbol {symbol}")
        holding.quantity = max(0, holding.quantity - quantity)


async def _get_latest_price(db: AsyncSession, symbol: str) -> float | None:
    result = await db.execute(
        select(Price.price)
        .where(Price.symbol == symbol)
        .order_by(Price.date.desc())
        .limit(1)
    )
    row = result.scalar_one_or_none()
    return row
