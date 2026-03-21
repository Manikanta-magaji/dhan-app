from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List
from datetime import date
from app.database import get_db
from app.models import Transaction, Asset
from app.schemas import TransactionCreate, TransactionUpdate, TransactionResponse

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    transaction: TransactionCreate, 
    db: AsyncSession = Depends(get_db)
):
    """Create a new transaction (immutable)."""
    # Verify asset exists
    result = await db.execute(select(Asset).where(Asset.id == transaction.asset_id))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    db_transaction = Transaction(**transaction.model_dump())
    db.add(db_transaction)
    await db.flush()
    await db.refresh(db_transaction)
    return db_transaction


@router.get("", response_model=List[TransactionResponse])
async def list_transactions(
    asset_id: int = None,
    transaction_type: str = None,
    start_date: date = None,
    end_date: date = None,
    db: AsyncSession = Depends(get_db)
):
    """List transactions with optional filters."""
    query = select(Transaction)
    
    if asset_id:
        query = query.where(Transaction.asset_id == asset_id)
    if transaction_type:
        query = query.where(Transaction.type == transaction_type)
    if start_date:
        query = query.where(Transaction.date >= start_date)
    if end_date:
        query = query.where(Transaction.date <= end_date)
    
    query = query.order_by(Transaction.date.desc(), Transaction.id.desc())
    result = await db.execute(query)
    transactions = result.scalars().all()
    return transactions


@router.get("/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(transaction_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific transaction by ID."""
    result = await db.execute(select(Transaction).where(Transaction.id == transaction_id))
    transaction = result.scalar_one_or_none()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction


@router.put("/{transaction_id}", response_model=TransactionResponse)
async def update_transaction(
    transaction_id: int,
    transaction_update: TransactionUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update a transaction."""
    result = await db.execute(select(Transaction).where(Transaction.id == transaction_id))
    transaction = result.scalar_one_or_none()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    update_data = transaction_update.model_dump(exclude_unset=True)
    
    # Verify asset exists if being updated
    if "asset_id" in update_data:
        asset_result = await db.execute(select(Asset).where(Asset.id == update_data["asset_id"]))
        asset = asset_result.scalar_one_or_none()
        if not asset:
            raise HTTPException(status_code=404, detail="Asset not found")
    
    for key, value in update_data.items():
        setattr(transaction, key, value)
    
    await db.flush()
    await db.refresh(transaction)
    return transaction


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction(transaction_id: int, db: AsyncSession = Depends(get_db)):
    """Delete a transaction."""
    result = await db.execute(select(Transaction).where(Transaction.id == transaction_id))
    transaction = result.scalar_one_or_none()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    await db.delete(transaction)
    await db.commit()
