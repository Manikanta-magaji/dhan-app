from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from datetime import date
from app.database import get_db
from app.models import Asset
from app.services.interest_calculator import InterestCalculationService
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any

router = APIRouter(prefix="/interest", tags=["interest"])


class InterestPreview(BaseModel):
    """Preview of pending interest calculation."""
    date: date
    amount: float
    description: str
    metadata: Optional[Dict[str, Any]] = None


class InterestCalculationRequest(BaseModel):
    """Request to calculate interest."""
    from_date: Optional[date] = Field(None, description="Calculate interest from this date (default: asset start date or last interest date)")
    to_date: Optional[date] = Field(None, description="Calculate interest up to this date (default: today for preview, allow future dates)")
    generate: bool = Field(False, description="If true, create transactions; if false, just preview")


class InterestCalculationResponse(BaseModel):
    """Response from interest calculation."""
    asset_id: int
    asset_name: str
    pending_interests: List[InterestPreview]
    total_interest: float
    transactions_created: int


@router.post("/calculate/{asset_id}", response_model=InterestCalculationResponse)
async def calculate_interest(
    asset_id: int,
    request: InterestCalculationRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Calculate pending interest for a fixed income asset.
    
    - If generate=False: Returns preview of interest to be calculated
    - If generate=True: Creates interest transactions and returns them
    """
    # Get asset
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    # Validate asset type
    if asset.type not in ["fixed_deposit", "recurring_deposit", "bond"]:
        raise HTTPException(
            status_code=400,
            detail=f"Interest calculation not supported for asset type: {asset.type}"
        )
    
    try:
        if request.generate:
            # Generate and save transactions
            transactions = await InterestCalculationService.generate_interest_transactions(
                asset, db, request.from_date, request.to_date, auto_commit=False
            )
            await db.commit()
            
            pending_interests = [
                InterestPreview(
                    date=t.date,
                    amount=t.amount,
                    description=t.description,
                    metadata=t.transaction_metadata
                )
                for t in transactions
            ]
            transactions_created = len(transactions)
        else:
            # Just preview
            pending_data = await InterestCalculationService.calculate_pending_interest(
                asset, db, request.from_date, request.to_date
            )
            pending_interests = [InterestPreview(**data) for data in pending_data]
            transactions_created = 0
        
        total_interest = sum(p.amount for p in pending_interests)
        
        return InterestCalculationResponse(
            asset_id=asset.id,
            asset_name=asset.name,
            pending_interests=pending_interests,
            total_interest=total_interest,
            transactions_created=transactions_created
        )
    
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/calculate-all", response_model=List[InterestCalculationResponse])
async def calculate_all_interests(
    request: InterestCalculationRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Calculate pending interest for all fixed income assets.
    """
    # Get all fixed income assets
    result = await db.execute(
        select(Asset).where(
            Asset.type.in_(["fixed_deposit", "recurring_deposit", "bond"])
        )
    )
    assets = result.scalars().all()
    
    responses = []
    for asset in assets:
        try:
            if request.generate:
                transactions = await InterestCalculationService.generate_interest_transactions(
                    asset, db, request.from_date, request.to_date, auto_commit=False
                )
                pending_interests = [
                    InterestPreview(
                        date=t.date,
                        amount=t.amount,
                        description=t.description,
                        metadata=t.transaction_metadata
                    )
                    for t in transactions
                ]
                transactions_created = len(transactions)
            else:
                pending_data = await InterestCalculationService.calculate_pending_interest(
                    asset, db, request.from_date, request.to_date
                )
                pending_interests = [InterestPreview(**data) for data in pending_data]
                transactions_created = 0
            
            if pending_interests:  # Only include assets with pending interest
                total_interest = sum(p.amount for p in pending_interests)
                responses.append(
                    InterestCalculationResponse(
                        asset_id=asset.id,
                        asset_name=asset.name,
                        pending_interests=pending_interests,
                        total_interest=total_interest,
                        transactions_created=transactions_created
                    )
                )
        except ValueError:
            # Skip assets with missing metadata
            continue
    
    if request.generate:
        await db.commit()
    
    return responses
