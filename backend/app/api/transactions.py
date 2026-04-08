import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Transaction, Asset, User
from app.schemas import TransactionCreate, TransactionResponse, PaginatedTransactions, TRANSACTION_TYPES
from app.api.auth import get_current_user

router = APIRouter()

# Sign convention: these types store as negative amounts
NEGATIVE_TYPES = {"withdrawal", "fee", "tax", "buy"}


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    data: TransactionCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if data.type not in TRANSACTION_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid transaction type. Must be one of: {TRANSACTION_TYPES}",
        )
    asset_result = await db.execute(select(Asset).where(Asset.id == data.asset_id))
    if asset_result.scalar_one_or_none() is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Asset does not exist")

    amount = data.amount
    if data.type in NEGATIVE_TYPES:
        amount = -abs(amount)
    else:
        amount = abs(amount)

    txn = Transaction(
        asset_id=data.asset_id,
        date=data.date,
        type=data.type,
        amount=amount,
        description=data.description,
        metadata_=data.metadata,
    )
    db.add(txn)
    await db.commit()
    await db.refresh(txn)
    return _txn_to_response(txn)


@router.get("", response_model=PaginatedTransactions)
async def list_transactions(
    asset_id: Optional[int] = Query(None),
    type: Optional[str] = Query(None),
    start_date: Optional[datetime.date] = Query(None),
    end_date: Optional[datetime.date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = select(Transaction)
    count_query = select(func.count()).select_from(Transaction)

    if asset_id is not None:
        query = query.where(Transaction.asset_id == asset_id)
        count_query = count_query.where(Transaction.asset_id == asset_id)
    if type is not None:
        query = query.where(Transaction.type == type)
        count_query = count_query.where(Transaction.type == type)
    if start_date is not None:
        query = query.where(Transaction.date >= start_date)
        count_query = count_query.where(Transaction.date >= start_date)
    if end_date is not None:
        query = query.where(Transaction.date <= end_date)
        count_query = count_query.where(Transaction.date <= end_date)

    total_result = await db.execute(count_query)
    total = total_result.scalar()

    offset = (page - 1) * page_size
    query = query.order_by(Transaction.date.desc(), Transaction.id.desc()).offset(offset).limit(page_size)
    result = await db.execute(query)
    items = [_txn_to_response(t) for t in result.scalars().all()]

    return PaginatedTransactions(items=items, total=total, page=page, page_size=page_size)


@router.put("/{transaction_id}")
async def update_transaction(transaction_id: int):
    raise HTTPException(
        status_code=status.HTTP_405_METHOD_NOT_ALLOWED,
        detail="Transactions are immutable and cannot be edited. Use an adjustment transaction instead.",
    )


@router.delete("/{transaction_id}")
async def delete_transaction(transaction_id: int):
    raise HTTPException(
        status_code=status.HTTP_405_METHOD_NOT_ALLOWED,
        detail="Transactions are immutable and cannot be deleted. Use an adjustment transaction instead.",
    )


def _txn_to_response(txn: Transaction) -> TransactionResponse:
    return TransactionResponse(
        id=txn.id,
        asset_id=txn.asset_id,
        date=txn.date,
        type=txn.type,
        amount=txn.amount,
        description=txn.description,
        metadata=txn.metadata_,
        created_at=txn.created_at,
    )
