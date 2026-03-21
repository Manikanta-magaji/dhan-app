from sqlalchemy import String, Float, Date, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from datetime import datetime, date
from typing import Optional, List
from app.database import Base


class Person(Base):
    """Person/family member who owns assets."""
    __tablename__ = "persons"
    
    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100))
    relationship_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # self, father, mother, etc.
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    assets: Mapped[List["Asset"]] = relationship(back_populates="person", cascade="all, delete-orphan")


class Asset(Base):
    """Generic asset table supporting all financial instruments."""
    __tablename__ = "assets"
    
    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    person_id: Mapped[int] = mapped_column(ForeignKey("persons.id"))
    name: Mapped[str] = mapped_column(String(200))
    type: Mapped[str] = mapped_column(String(50))  # bank, fixed_deposit, bond, equity_account, etc.
    institution: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)  # bank or issuer name
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    end_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)  # for maturity/closing
    asset_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # asset-specific data (interest_rate, principal, etc.)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    person: Mapped["Person"] = relationship(back_populates="assets")
    transactions: Mapped[List["Transaction"]] = relationship(back_populates="asset", cascade="all, delete-orphan")
    holdings: Mapped[List["Holding"]] = relationship(back_populates="asset", cascade="all, delete-orphan")


class Transaction(Base):
    """Immutable transaction ledger - never edit, only add."""
    __tablename__ = "transactions"
    
    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id"))
    date: Mapped[date] = mapped_column(Date)
    type: Mapped[str] = mapped_column(String(50))  # deposit, withdrawal, interest, dividend, buy, sell, etc.
    amount: Mapped[float] = mapped_column(Float)  # positive for income/deposits, negative for withdrawals/fees
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    transaction_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # transaction-specific data
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    asset: Mapped["Asset"] = relationship(back_populates="transactions")


class Holding(Base):
    """Equity holdings - derived from transactions."""
    __tablename__ = "holdings"
    
    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id"))
    symbol: Mapped[str] = mapped_column(String(50))  # stock symbol
    quantity: Mapped[float] = mapped_column(Float, default=0)
    avg_price: Mapped[float] = mapped_column(Float, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), onupdate=func.now(), nullable=True)
    
    # Relationships
    asset: Mapped["Asset"] = relationship(back_populates="holdings")


class Price(Base):
    """Market price data for symbols."""
    __tablename__ = "prices"
    
    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    symbol: Mapped[str] = mapped_column(String(50), index=True)
    date: Mapped[date] = mapped_column(Date, index=True)
    price: Mapped[float] = mapped_column(Float)
    source: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # manual, yahoo, nse, etc.
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
