from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from app.database import get_db
from app.schemas import (
    NetWorthResponse, 
    IncomeResponse, 
    AssetAllocationResponse,
    AssetBalanceResponse
)
from app.services.analytics import (
    calculate_net_worth,
    calculate_financial_year_income,
    calculate_asset_allocation,
    get_all_asset_balances
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/net-worth", response_model=NetWorthResponse)
async def get_net_worth(db: AsyncSession = Depends(get_db)):
    """
    Calculate total net worth across all assets.
    Balances are computed from transactions, never stored.
    """
    return await calculate_net_worth(db)


@router.get("/income/{financial_year}", response_model=IncomeResponse)
async def get_financial_year_income(
    financial_year: int,
    db: AsyncSession = Depends(get_db)
):
    """
    Calculate income for a specific financial year.
    
    Args:
        financial_year: Year when FY starts (e.g., 2025 for FY 2025-26)
    """
    return await calculate_financial_year_income(financial_year, db)


@router.get("/allocation", response_model=AssetAllocationResponse)
async def get_asset_allocation(db: AsyncSession = Depends(get_db)):
    """Calculate portfolio allocation across equity, debt, cash, and other."""
    return await calculate_asset_allocation(db)


@router.get("/balances", response_model=List[AssetBalanceResponse])
async def get_asset_balances(db: AsyncSession = Depends(get_db)):
    """Get current balance for all assets (computed from transactions)."""
    return await get_all_asset_balances(db)
