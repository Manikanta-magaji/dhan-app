import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func, and_, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Asset, Transaction, Holding, Price, Person, User
from app.schemas import (
    NetWorthResponse, AllocationResponse, FYIncomeResponse,
    IncomeBreakdownResponse, NetWorthHistoryResponse,
    IncomeProjectionRequest, IncomeProjectionResponse,
)
from app.api.auth import get_current_user
from app.services.interest import calculate_periodic_interest

router = APIRouter()

INCOME_TYPES = {"interest", "dividend"}


@router.get("/net-worth", response_model=NetWorthResponse)
async def get_net_worth(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    # Get balance for every asset
    assets_result = await db.execute(select(Asset))
    assets = assets_result.scalars().all()

    person_totals: dict[int, dict] = {}
    type_totals: dict[str, float] = {}
    total = 0.0

    for asset in assets:
        balance = await _asset_value(db, asset)
        total += balance

        # by person
        if asset.person_id not in person_totals:
            p_result = await db.execute(select(Person).where(Person.id == asset.person_id))
            p = p_result.scalar_one_or_none()
            person_totals[asset.person_id] = {"person_id": asset.person_id, "name": p.name if p else str(asset.person_id), "net_worth": 0.0}
        person_totals[asset.person_id]["net_worth"] += balance

        # by type
        type_totals[asset.type] = type_totals.get(asset.type, 0.0) + balance

    return NetWorthResponse(
        total=round(total, 2),
        by_person=[{"person_id": v["person_id"], "name": v["name"], "net_worth": round(v["net_worth"], 2)} for v in person_totals.values()],
        by_asset_type=[{"type": k, "value": round(v, 2)} for k, v in type_totals.items()],
    )


@router.get("/allocation", response_model=AllocationResponse)
async def get_allocation(
    person_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = select(Asset)
    if person_id is not None:
        query = query.where(Asset.person_id == person_id)
    result = await db.execute(query)
    assets = result.scalars().all()

    type_totals: dict[str, float] = {}
    grand_total = 0.0

    for asset in assets:
        val = await _asset_value(db, asset)
        type_totals[asset.type] = type_totals.get(asset.type, 0.0) + val
        grand_total += val

    allocations = []
    for asset_type, val in type_totals.items():
        pct = round((val / grand_total * 100), 2) if grand_total > 0 else 0.0
        allocations.append({"type": asset_type, "value": round(val, 2), "percentage": pct})

    return AllocationResponse(allocations=allocations)


@router.get("/income/{fy_year}", response_model=FYIncomeResponse)
async def get_fy_income(
    fy_year: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    fy_start = datetime.date(fy_year, 4, 1)
    fy_end = datetime.date(fy_year + 1, 3, 31)

    result = await db.execute(
        select(Transaction)
        .where(
            and_(
                Transaction.type.in_(INCOME_TYPES),
                Transaction.date >= fy_start,
                Transaction.date <= fy_end,
            )
        )
    )
    transactions = result.scalars().all()

    person_income: dict[int, dict] = {}
    type_income: dict[str, float] = {}
    total = 0.0

    for txn in transactions:
        # get person via asset
        asset_result = await db.execute(select(Asset).where(Asset.id == txn.asset_id))
        asset = asset_result.scalar_one_or_none()
        if asset is None:
            continue

        total += txn.amount
        type_income[txn.type] = type_income.get(txn.type, 0.0) + txn.amount

        if asset.person_id not in person_income:
            p_result = await db.execute(select(Person).where(Person.id == asset.person_id))
            p = p_result.scalar_one_or_none()
            person_income[asset.person_id] = {
                "person_id": asset.person_id,
                "name": p.name if p else str(asset.person_id),
                "interest": 0.0,
                "dividend": 0.0,
                "total": 0.0,
            }
        person_income[asset.person_id][txn.type] = person_income[asset.person_id].get(txn.type, 0.0) + txn.amount
        person_income[asset.person_id]["total"] += txn.amount

    return FYIncomeResponse(
        fy_year=f"{fy_year}-{fy_year + 1}",
        total=round(total, 2),
        by_person=[{**v, "interest": round(v.get("interest", 0), 2), "dividend": round(v.get("dividend", 0), 2), "total": round(v["total"], 2)} for v in person_income.values()],
        by_type=[{"type": k, "amount": round(v, 2)} for k, v in type_income.items()],
    )


@router.get("/income/{fy_year}/breakdown", response_model=IncomeBreakdownResponse)
async def get_fy_income_breakdown(
    fy_year: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    fy_start = datetime.date(fy_year, 4, 1)
    fy_end = datetime.date(fy_year + 1, 3, 31)

    result = await db.execute(
        select(Transaction)
        .where(
            and_(
                Transaction.type.in_(INCOME_TYPES),
                Transaction.date >= fy_start,
                Transaction.date <= fy_end,
            )
        )
    )
    transactions = result.scalars().all()

    asset_income: dict[int, dict] = {}
    for txn in transactions:
        if txn.asset_id not in asset_income:
            asset_result = await db.execute(select(Asset).where(Asset.id == txn.asset_id))
            asset = asset_result.scalar_one_or_none()
            asset_income[txn.asset_id] = {
                "asset_id": txn.asset_id,
                "asset_name": asset.name if asset else str(txn.asset_id),
                "asset_type": asset.type if asset else "unknown",
                "total_income": 0.0,
            }
        asset_income[txn.asset_id]["total_income"] += txn.amount

    breakdown = [
        {**v, "total_income": round(v["total_income"], 2)}
        for v in asset_income.values()
    ]
    breakdown.sort(key=lambda x: x["total_income"], reverse=True)

    return IncomeBreakdownResponse(fy_year=f"{fy_year}-{fy_year + 1}", breakdown=breakdown)


@router.get("/net-worth/history", response_model=NetWorthHistoryResponse)
async def get_net_worth_history(
    months: int = Query(12, ge=1, le=60),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    today = datetime.date.today()
    data = []

    for i in range(months - 1, -1, -1):
        # compute first day of month going back
        month = today.month - i
        year = today.year
        while month <= 0:
            month += 12
            year -= 1
        cutoff = datetime.date(year, month, 1)

        assets_result = await db.execute(select(Asset))
        assets = assets_result.scalars().all()

        total = 0.0
        for asset in assets:
            result = await db.execute(
                select(func.coalesce(func.sum(Transaction.amount), 0.0)).where(
                    and_(Transaction.asset_id == asset.id, Transaction.date <= cutoff)
                )
            )
            total += result.scalar()

        data.append({"date": str(cutoff), "net_worth": round(total, 2)})

    return NetWorthHistoryResponse(data=data)


@router.post("/income/projection", response_model=IncomeProjectionResponse)
async def project_income(
    request: IncomeProjectionRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    today = datetime.date.today()
    end_date = datetime.date(
        today.year + (today.month - 1 + request.months) // 12,
        (today.month - 1 + request.months) % 12 + 1,
        1,
    )

    monthly_income: dict[str, float] = {}
    total = 0.0

    for asset_id in request.asset_ids:
        asset_result = await db.execute(select(Asset).where(Asset.id == asset_id))
        asset = asset_result.scalar_one_or_none()
        if asset is None:
            continue
        meta = asset.metadata_ or {}
        principal = meta.get("principal", 0)
        rate = meta.get("interest_rate", meta.get("coupon_rate", 0))
        payout_frequency = meta.get("payout_frequency", meta.get("coupon_frequency", "quarterly"))
        if not principal or not rate:
            continue

        periods = calculate_periodic_interest(
            principal=principal,
            rate=rate,
            payout_frequency=payout_frequency,
            start_date=today,
            end_date=end_date,
        )
        for p in periods:
            month_key = str(p["period_end"])[:7]
            monthly_income[month_key] = monthly_income.get(month_key, 0.0) + p["interest"]
            total += p["interest"]

    projections = [{"month": k, "income": round(v, 2)} for k, v in sorted(monthly_income.items())]
    return IncomeProjectionResponse(projections=projections, total=round(total, 2))


async def _asset_value(db: AsyncSession, asset: Asset) -> float:
    """Get market value for equity, transaction balance for others."""
    if asset.type in ("equity_account", "mutual_fund_account"):
        holdings_result = await db.execute(select(Holding).where(Holding.asset_id == asset.id))
        holdings = holdings_result.scalars().all()
        total = 0.0
        for h in holdings:
            price_result = await db.execute(
                select(Price.price)
                .where(Price.symbol == h.symbol)
                .order_by(Price.date.desc())
                .limit(1)
            )
            price = price_result.scalar_one_or_none() or h.avg_price
            total += h.quantity * price
        return round(total, 2)
    else:
        result = await db.execute(
            select(func.coalesce(func.sum(Transaction.amount), 0.0)).where(
                Transaction.asset_id == asset.id
            )
        )
        return result.scalar()
