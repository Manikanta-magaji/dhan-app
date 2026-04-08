import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field


# --- Auth ---
class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# --- Person ---
class PersonCreate(BaseModel):
    name: str
    relationship: Optional[str] = None
    notes: Optional[str] = None


class PersonUpdate(BaseModel):
    name: Optional[str] = None
    relationship: Optional[str] = None
    notes: Optional[str] = None


class PersonResponse(BaseModel):
    id: int
    name: str
    relationship: Optional[str] = Field(None, alias="relation")
    notes: Optional[str] = None
    created_at: datetime.datetime

    model_config = {"from_attributes": True, "populate_by_name": True}


# --- Asset ---
ASSET_TYPES = [
    "bank", "fixed_deposit", "recurring_deposit", "bond",
    "cash_debt", "equity_account", "mutual_fund_account", "gold", "other"
]


class AssetCreate(BaseModel):
    person_id: int
    name: str
    type: str
    institution: Optional[str] = None
    currency: str = "INR"
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    metadata: Optional[dict[str, Any]] = None


class AssetUpdate(BaseModel):
    name: Optional[str] = None
    institution: Optional[str] = None
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    metadata: Optional[dict[str, Any]] = None


class AssetResponse(BaseModel):
    id: int
    person_id: int
    name: str
    type: str
    institution: Optional[str] = None
    currency: str
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime.datetime
    balance: float = 0.0

    model_config = {"from_attributes": True}


# --- Transaction ---
TRANSACTION_TYPES = [
    "deposit", "withdrawal", "interest", "dividend", "buy", "sell",
    "repayment", "transfer", "fee", "tax", "adjustment", "default"
]


class TransactionCreate(BaseModel):
    asset_id: int
    date: datetime.date
    type: str
    amount: float
    description: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None


class TransactionResponse(BaseModel):
    id: int
    asset_id: int
    date: datetime.date
    type: str
    amount: float
    description: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class PaginatedTransactions(BaseModel):
    items: list[TransactionResponse]
    total: int
    page: int
    page_size: int


# --- Holding ---
class HoldingResponse(BaseModel):
    id: int
    asset_id: int
    symbol: str
    quantity: float
    avg_price: float
    latest_price: Optional[float] = None
    market_value: Optional[float] = None
    unrealized_gain: Optional[float] = None

    model_config = {"from_attributes": True}


# --- Price ---
class PriceCreate(BaseModel):
    symbol: str
    date: datetime.date
    price: float
    source: Optional[str] = "manual"


class PriceResponse(BaseModel):
    id: int
    symbol: str
    date: datetime.date
    price: float
    source: Optional[str] = None

    model_config = {"from_attributes": True}


# --- Analytics ---
class NetWorthResponse(BaseModel):
    total: float
    by_person: list[dict[str, Any]]
    by_asset_type: list[dict[str, Any]]


class AllocationResponse(BaseModel):
    allocations: list[dict[str, Any]]


class FYIncomeResponse(BaseModel):
    fy_year: str
    total: float
    by_person: list[dict[str, Any]]
    by_type: list[dict[str, Any]]


class IncomeBreakdownResponse(BaseModel):
    fy_year: str
    breakdown: list[dict[str, Any]]


class NetWorthHistoryResponse(BaseModel):
    data: list[dict[str, Any]]


class IncomeProjectionRequest(BaseModel):
    asset_ids: list[int]
    months: int = 12


class IncomeProjectionResponse(BaseModel):
    projections: list[dict[str, Any]]
    total: float


# --- Interest Generation ---
class GenerateInterestRequest(BaseModel):
    start_date: datetime.date
    end_date: datetime.date
