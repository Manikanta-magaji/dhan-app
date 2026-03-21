from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Dict
from datetime import date, datetime
from app.models import Asset, Transaction, Person
from app.config import get_settings

settings = get_settings()


async def calculate_asset_balance(asset_id: int, db: AsyncSession) -> float:
    """
    Calculate asset balance from transactions (never stored directly).
    This is the core principle of the transaction ledger model.
    """
    result = await db.execute(
        select(func.sum(Transaction.amount))
        .where(Transaction.asset_id == asset_id)
    )
    balance = result.scalar() or 0.0
    return float(balance)


async def calculate_net_worth(db: AsyncSession) -> Dict:
    """
    Calculate total net worth across all assets.
    Returns breakdown by person and asset type.
    """
    # Get all assets with their persons
    result = await db.execute(
        select(Asset, Person)
        .join(Person, Asset.person_id == Person.id)
    )
    assets_with_persons = result.all()
    
    total_net_worth = 0.0
    by_person = {}
    by_asset_type = {}
    
    for asset, person in assets_with_persons:
        balance = await calculate_asset_balance(asset.id, db)
        total_net_worth += balance
        
        # Aggregate by person
        if person.name not in by_person:
            by_person[person.name] = 0.0
        by_person[person.name] += balance
        
        # Aggregate by asset type
        if asset.type not in by_asset_type:
            by_asset_type[asset.type] = 0.0
        by_asset_type[asset.type] += balance
    
    return {
        "total_net_worth": total_net_worth,
        "by_person": by_person,
        "by_asset_type": by_asset_type,
        "currency": settings.default_currency
    }


async def calculate_financial_year_income(
    financial_year: int,
    db: AsyncSession
) -> Dict:
    """
    Calculate income for a financial year (Apr-Mar by default).
    
    Args:
        financial_year: Year when FY starts (e.g., 2025 for FY 2025-26)
    """
    # Calculate FY date range
    fy_start = date(financial_year, settings.financial_year_start_month, settings.financial_year_start_day)
    fy_end = date(financial_year + 1, settings.financial_year_start_month, settings.financial_year_start_day)
    
    # Income transaction types
    income_types = ["interest", "dividend", "gain"]
    
    # Get all income transactions in the FY
    result = await db.execute(
        select(Transaction, Asset, Person)
        .join(Asset, Transaction.asset_id == Asset.id)
        .join(Person, Asset.person_id == Person.id)
        .where(Transaction.date >= fy_start)
        .where(Transaction.date < fy_end)
        .where(Transaction.type.in_(income_types))
    )
    transactions_with_details = result.all()
    
    total_income = 0.0
    by_person = {}
    by_type = {}
    
    for transaction, asset, person in transactions_with_details:
        total_income += transaction.amount
        
        # Aggregate by person
        if person.name not in by_person:
            by_person[person.name] = 0.0
        by_person[person.name] += transaction.amount
        
        # Aggregate by transaction type
        if transaction.type not in by_type:
            by_type[transaction.type] = 0.0
        by_type[transaction.type] += transaction.amount
    
    return {
        "financial_year": f"FY {financial_year}-{str(financial_year + 1)[-2:]}",
        "total_income": total_income,
        "by_person": by_person,
        "by_type": by_type,
        "currency": settings.default_currency
    }


async def calculate_asset_allocation(db: AsyncSession) -> Dict:
    """
    Calculate portfolio allocation across equity, debt, cash, and other.
    """
    # Asset type categorization
    equity_types = ["equity_account", "mutual_fund_account"]
    debt_types = ["fixed_deposit", "recurring_deposit", "bond"]
    cash_types = ["bank"]
    
    result = await db.execute(select(Asset))
    assets = result.scalars().all()
    
    equity_value = 0.0
    debt_value = 0.0
    cash_value = 0.0
    other_value = 0.0
    total_value = 0.0
    
    for asset in assets:
        balance = await calculate_asset_balance(asset.id, db)
        total_value += balance
        
        if asset.type in equity_types:
            equity_value += balance
        elif asset.type in debt_types:
            debt_value += balance
        elif asset.type in cash_types:
            cash_value += balance
        else:
            other_value += balance
    
    # Calculate percentages
    if total_value > 0:
        equity_pct = (equity_value / total_value) * 100
        debt_pct = (debt_value / total_value) * 100
        cash_pct = (cash_value / total_value) * 100
        other_pct = (other_value / total_value) * 100
    else:
        equity_pct = debt_pct = cash_pct = other_pct = 0.0
    
    return {
        "equity_percentage": round(equity_pct, 2),
        "debt_percentage": round(debt_pct, 2),
        "cash_percentage": round(cash_pct, 2),
        "other_percentage": round(other_pct, 2),
        "total_value": total_value,
        "currency": settings.default_currency
    }


async def get_all_asset_balances(db: AsyncSession) -> list:
    """Get balances for all assets."""
    result = await db.execute(select(Asset))
    assets = result.scalars().all()
    
    balances = []
    for asset in assets:
        balance = await calculate_asset_balance(asset.id, db)
        balances.append({
            "asset_id": asset.id,
            "asset_name": asset.name,
            "balance": balance,
            "currency": asset.currency
        })
    
    return balances
