from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Asset, Person, Transaction, User
from app.schemas import AssetCreate, AssetUpdate, AssetResponse, GenerateInterestRequest, ASSET_TYPES
from app.api.auth import get_current_user
from app.services.interest import calculate_periodic_interest

router = APIRouter()


async def _compute_balance(db: AsyncSession, asset_id: int) -> float:
    result = await db.execute(
        select(func.coalesce(func.sum(Transaction.amount), 0.0)).where(
            Transaction.asset_id == asset_id
        )
    )
    return result.scalar()


@router.post("", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
async def create_asset(
    data: AssetCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if data.type not in ASSET_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid asset type. Must be one of: {ASSET_TYPES}",
        )
    person = await db.execute(select(Person).where(Person.id == data.person_id))
    if person.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Person does not exist"
        )
    asset = Asset(
        person_id=data.person_id,
        name=data.name,
        type=data.type,
        institution=data.institution,
        currency=data.currency,
        start_date=data.start_date,
        end_date=data.end_date,
        metadata_=data.metadata,
    )
    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    resp = AssetResponse.model_validate(
        {**_asset_to_dict(asset), "balance": 0.0}
    )
    return resp


@router.get("", response_model=list[AssetResponse])
async def list_assets(
    person_id: Optional[int] = Query(None),
    type: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = select(Asset)
    if person_id is not None:
        query = query.where(Asset.person_id == person_id)
    if type is not None:
        query = query.where(Asset.type == type)
    result = await db.execute(query.order_by(Asset.name))
    assets = result.scalars().all()
    response = []
    for asset in assets:
        balance = await _compute_balance(db, asset.id)
        response.append(AssetResponse.model_validate({**_asset_to_dict(asset), "balance": balance}))
    return response


@router.get("/{asset_id}", response_model=AssetResponse)
async def get_asset(
    asset_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found")
    balance = await _compute_balance(db, asset.id)
    return AssetResponse.model_validate({**_asset_to_dict(asset), "balance": balance})


@router.put("/{asset_id}", response_model=AssetResponse)
async def update_asset(
    asset_id: int,
    data: AssetUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found")
    update_data = data.model_dump(exclude_unset=True)
    if "metadata" in update_data:
        asset.metadata_ = update_data.pop("metadata")
    for field, value in update_data.items():
        setattr(asset, field, value)
    await db.commit()
    await db.refresh(asset)
    balance = await _compute_balance(db, asset.id)
    return AssetResponse.model_validate({**_asset_to_dict(asset), "balance": balance})


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset(
    asset_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found")
    txn_count = await db.execute(
        select(func.count()).select_from(Transaction).where(Transaction.asset_id == asset_id)
    )
    if txn_count.scalar() > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete asset with existing transactions. Remove transactions first.",
        )
    await db.delete(asset)
    await db.commit()


@router.post("/{asset_id}/generate-interest")
async def generate_interest(
    asset_id: int,
    data: GenerateInterestRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found")

    meta = asset.metadata_ or {}
    principal = meta.get("principal", 0)
    rate = meta.get("interest_rate", meta.get("coupon_rate", 0))
    payout_frequency = meta.get("payout_frequency", meta.get("coupon_frequency", "quarterly"))

    if not principal or not rate:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Asset metadata missing principal or interest_rate",
        )

    # Check for existing interest transactions in this period
    existing = await db.execute(
        select(func.count()).select_from(Transaction).where(
            and_(
                Transaction.asset_id == asset_id,
                Transaction.type == "interest",
                Transaction.date >= data.start_date,
                Transaction.date <= data.end_date,
            )
        )
    )
    if existing.scalar() > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Interest transactions already exist for this asset in the given period",
        )

    periods = calculate_periodic_interest(
        principal=principal,
        rate=rate,
        payout_frequency=payout_frequency,
        start_date=data.start_date,
        end_date=data.end_date,
    )

    created = []
    for period in periods:
        txn = Transaction(
            asset_id=asset_id,
            date=period["period_end"],
            type="interest",
            amount=period["interest"],
            description=f"Interest for {period['period_start']} to {period['period_end']} ({period['days']} days)",
        )
        db.add(txn)
        created.append({
            "period_start": str(period["period_start"]),
            "period_end": str(period["period_end"]),
            "days": period["days"],
            "interest": period["interest"],
        })

    await db.commit()
    return {"generated": len(created), "transactions": created}


def _asset_to_dict(asset: Asset) -> dict:
    return {
        "id": asset.id,
        "person_id": asset.person_id,
        "name": asset.name,
        "type": asset.type,
        "institution": asset.institution,
        "currency": asset.currency,
        "start_date": asset.start_date,
        "end_date": asset.end_date,
        "metadata": asset.metadata_,
        "created_at": asset.created_at,
    }
