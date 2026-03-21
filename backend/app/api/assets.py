from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from typing import List
from app.database import get_db
from app.models import Asset, Person, Transaction
from app.schemas import AssetCreate, AssetUpdate, AssetResponse

router = APIRouter(prefix="/assets", tags=["assets"])


@router.post("", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
async def create_asset(asset: AssetCreate, db: AsyncSession = Depends(get_db)):
    """Create a new asset."""
    # Verify person exists
    result = await db.execute(select(Person).where(Person.id == asset.person_id))
    person = result.scalar_one_or_none()
    if not person:
        raise HTTPException(status_code=404, detail="Person not found")
    
    db_asset = Asset(**asset.model_dump())
    db.add(db_asset)
    await db.flush()
    await db.refresh(db_asset)
    return db_asset


@router.get("", response_model=List[AssetResponse])
async def list_assets(
    person_id: int = None, 
    asset_type: str = None,
    db: AsyncSession = Depends(get_db)
):
    """List all assets with optional filters."""
    query = select(Asset)
    
    if person_id:
        query = query.where(Asset.person_id == person_id)
    if asset_type:
        query = query.where(Asset.type == asset_type)
    
    query = query.order_by(Asset.id)
    result = await db.execute(query)
    assets = result.scalars().all()
    return assets


@router.get("/{asset_id}", response_model=AssetResponse)
async def get_asset(asset_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific asset by ID."""
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset


@router.put("/{asset_id}", response_model=AssetResponse)
async def update_asset(
    asset_id: int,
    asset_update: AssetUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update an asset."""
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    update_data = asset_update.model_dump(exclude_unset=True)
    
    # Verify person exists if being updated
    if "person_id" in update_data:
        person_result = await db.execute(select(Person).where(Person.id == update_data["person_id"]))
        person = person_result.scalar_one_or_none()
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
    
    for key, value in update_data.items():
        setattr(asset, key, value)
    
    await db.flush()
    await db.refresh(asset)
    return asset


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset(asset_id: int, db: AsyncSession = Depends(get_db)):
    """Delete an asset and all its related transactions."""
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    # Delete all related transactions first
    await db.execute(delete(Transaction).where(Transaction.asset_id == asset_id))
    
    # Delete the asset
    await db.delete(asset)
    await db.commit()
    return None
