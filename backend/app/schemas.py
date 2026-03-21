from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from datetime import date, datetime


# Person Schemas
class PersonBase(BaseModel):
    name: str = Field(..., max_length=100)
    relationship_type: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = None


class PersonCreate(PersonBase):
    pass


class PersonUpdate(PersonBase):
    name: Optional[str] = Field(None, max_length=100)
    relationship_type: Optional[str] = Field(None, max_length=50)


class PersonResponse(PersonBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


# Asset Schemas
class AssetBase(BaseModel):
    person_id: int
    name: str = Field(..., max_length=200)
    type: str = Field(..., max_length=50)
    institution: Optional[str] = Field(None, max_length=200)
    currency: str = Field(default="INR", max_length=3)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    asset_metadata: Optional[Dict[str, Any]] = None


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    person_id: Optional[int] = None
    name: Optional[str] = Field(None, max_length=200)
    type: Optional[str] = Field(None, max_length=50)
    institution: Optional[str] = Field(None, max_length=200)
    currency: Optional[str] = Field(None, max_length=3)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    asset_metadata: Optional[Dict[str, Any]] = None


class AssetResponse(AssetBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


# Transaction Schemas
class TransactionBase(BaseModel):
    asset_id: int
    date: date
    type: str = Field(..., max_length=50)
    amount: float
    description: Optional[str] = None
    transaction_metadata: Optional[Dict[str, Any]] = None


class TransactionCreate(TransactionBase):
    pass


class TransactionUpdate(BaseModel):
    asset_id: Optional[int] = None
    date: Optional[date] = None
    type: Optional[str] = Field(None, max_length=50)
    amount: Optional[float] = None
    description: Optional[str] = None
    transaction_metadata: Optional[Dict[str, Any]] = None


class TransactionResponse(TransactionBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


# Holding Schemas
class HoldingBase(BaseModel):
    asset_id: int
    symbol: str = Field(..., max_length=50)
    quantity: float = 0
    avg_price: float = 0


class HoldingCreate(HoldingBase):
    pass


class HoldingUpdate(BaseModel):
    quantity: Optional[float] = None
    avg_price: Optional[float] = None


class HoldingResponse(HoldingBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


# Price Schemas
class PriceBase(BaseModel):
    symbol: str = Field(..., max_length=50)
    date: date
    price: float
    source: Optional[str] = Field(None, max_length=50)


class PriceCreate(PriceBase):
    pass


class PriceResponse(PriceBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


# Analytics Schemas
class NetWorthResponse(BaseModel):
    total_net_worth: float
    by_person: Dict[str, float]
    by_asset_type: Dict[str, float]
    currency: str


class IncomeResponse(BaseModel):
    financial_year: str
    total_income: float
    by_person: Dict[str, float]
    by_type: Dict[str, float]
    currency: str


class AssetAllocationResponse(BaseModel):
    equity_percentage: float
    debt_percentage: float
    cash_percentage: float
    other_percentage: float
    total_value: float
    currency: str


class AssetBalanceResponse(BaseModel):
    asset_id: int
    asset_name: str
    balance: float
    currency: str
