from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import date, datetime
from dateutil.relativedelta import relativedelta
from typing import List, Dict, Any, Optional
from app.models import Asset, Transaction
from app.config import get_settings

settings = get_settings()


class InterestCalculationService:
    """Service for calculating interest on fixed income instruments."""
    
    INTEREST_FREQUENCIES = {
        "monthly": 1,
        "quarterly": 3,
        "semi_annually": 6,
        "annually": 12,
        "at_maturity": None
    }
    
    @staticmethod
    def calculate_simple_interest(principal: float, rate: float, days: int) -> float:
        """Calculate simple interest for given days."""
        return (principal * rate * days) / (365 * 100)
    
    @staticmethod
    def calculate_compound_interest(
        principal: float, 
        rate: float, 
        start_date: date, 
        end_date: date,
        compounding_frequency: str = "quarterly"
    ) -> float:
        """
        Calculate compound interest.
        
        Args:
            principal: Principal amount
            rate: Annual interest rate percentage
            start_date: Start date
            end_date: End date
            compounding_frequency: Frequency of compounding (monthly, quarterly, semi_annually, annually)
        
        Returns:
            Interest amount (not including principal)
        """
        # Determine compounding periods per year
        periods_per_year = {
            "monthly": 12,
            "quarterly": 4,
            "semi_annually": 2,
            "annually": 1
        }.get(compounding_frequency, 4)  # Default to quarterly
        
        # Calculate time in years (using exact day count)
        days = (end_date - start_date).days
        years = days / 365.0
        
        # Compound interest formula: A = P(1 + r/n)^(nt)
        # where n = compounding periods per year, t = time in years
        rate_decimal = rate / 100.0
        amount = principal * pow(1 + rate_decimal / periods_per_year, periods_per_year * years)
        
        return amount - principal
    
    @staticmethod
    def calculate_rd_interest(
        monthly_installment: float,
        rate: float,
        start_date: date,
        interest_date: date,
        use_compound: bool = False,
        compounding_frequency: str = "quarterly"
    ) -> float:
        """
        Calculate interest for Recurring Deposit.
        
        For RD, monthly installments are deposited and each earns interest
        from its deposit date to the interest calculation date.
        
        Args:
            monthly_installment: Amount deposited each month
            rate: Annual interest rate percentage
            start_date: RD start date (first installment date)
            interest_date: Date up to which interest is calculated
            use_compound: Whether to use compound interest (default: False)
            compounding_frequency: Frequency of compounding if use_compound is True
        
        Returns:
            Total interest amount
        """
        total_interest = 0.0
        current_installment_date = start_date
        
        # Determine compounding periods per year for compound interest
        periods_per_year = {
            "monthly": 12,
            "quarterly": 4,
            "semi_annually": 2,
            "annually": 1
        }.get(compounding_frequency, 4)  # Default to quarterly
        
        # Calculate interest for each monthly installment
        while current_installment_date <= interest_date:
            days_earning = (interest_date - current_installment_date).days
            if days_earning > 0:
                if use_compound:
                    # Compound interest: A = P(1 + r/n)^(nt) - P
                    years = days_earning / 365.0
                    rate_decimal = rate / 100.0
                    amount = monthly_installment * pow(
                        1 + rate_decimal / periods_per_year,
                        periods_per_year * years
                    )
                    interest = amount - monthly_installment
                else:
                    # Simple interest: I = P * r * t / 100
                    interest = (monthly_installment * rate * days_earning) / (365 * 100)
                
                total_interest += interest
            
            # Move to next month
            current_installment_date = current_installment_date + relativedelta(months=1)
        
        return total_interest
    
    @staticmethod
    def generate_interest_dates(
        start_date: date,
        end_date: date,
        frequency: str
    ) -> List[date]:
        """Generate list of interest payout dates based on frequency."""
        if frequency == "at_maturity":
            return [end_date]
        
        months_interval = InterestCalculationService.INTEREST_FREQUENCIES.get(frequency)
        if not months_interval:
            raise ValueError(f"Invalid frequency: {frequency}")
        
        interest_dates = []
        current_date = start_date + relativedelta(months=months_interval)
        
        while current_date <= end_date:
            interest_dates.append(current_date)
            current_date += relativedelta(months=months_interval)
        
        # Add final maturity date if not already included
        if not interest_dates or interest_dates[-1] < end_date:
            interest_dates.append(end_date)
        
        return interest_dates
    
    @staticmethod
    async def calculate_pending_interest(
        asset: Asset,
        db: AsyncSession,
        from_date: Optional[date] = None,
        to_date: Optional[date] = None
    ) -> List[Dict[str, Any]]:
        """
        Calculate pending interest for an asset within a date range.
        
        Args:
            asset: Asset to calculate interest for
            db: Database session
            from_date: Start of date range (optional, defaults to last interest date or asset start)
            to_date: End of date range (optional, defaults to today for existing transactions, 
                     but can be future dates for preview)
        
        Returns:
            List of interest transaction data
        """
        # Validate asset type
        if asset.type not in ["fixed_deposit", "recurring_deposit", "bond"]:
            return []
        
        # Extract metadata
        metadata = asset.asset_metadata or {}
        
        # For RD, use monthly_installment; for FD/Bond, use principal
        # Support both field names for backward compatibility
        monthly_installment = metadata.get("monthly_installment") or metadata.get("principal")
        principal = metadata.get("principal")
        interest_rate = metadata.get("interest_rate")
        frequency = metadata.get("interest_frequency", "at_maturity")
        
        # For at_maturity frequency, default to_date should be the asset's end_date (maturity date)
        # For other frequencies, default to today
        if to_date is None:
            if frequency == "at_maturity" and asset.end_date:
                to_date = asset.end_date
            else:
                to_date = date.today()
        
        # Determine which field to use based on asset type
        is_recurring_deposit = (asset.type == "recurring_deposit")
        
        if is_recurring_deposit:
            if not monthly_installment or not interest_rate:
                raise ValueError("Recurring Deposit must have monthly_installment (or principal) and interest_rate in metadata")
        else:
            if not principal or not interest_rate:
                raise ValueError("Asset must have principal and interest_rate in metadata")
        
        start_date = asset.start_date
        end_date = asset.end_date
        
        if not start_date:
            raise ValueError("Asset must have start_date")
        
        # Validate date range against asset boundaries
        # If to_date is before asset start, no interest to calculate
        if to_date < start_date:
            return []
        
        # If from_date is specified and after asset end_date, no interest to calculate
        if from_date and end_date and from_date > end_date:
            return []
        
        # Determine calculation end date
        # Don't calculate beyond asset maturity if it exists
        calc_end_date = min(end_date, to_date) if end_date else to_date
        
        # Ensure calc_end_date is not before start_date
        if calc_end_date < start_date:
            return []
        
        # Get existing interest transactions
        result = await db.execute(
            select(Transaction)
            .where(Transaction.asset_id == asset.id)
            .where(Transaction.type == "interest")
        )
        existing_transactions = result.scalars().all()
        existing_dates = {t.date for t in existing_transactions}
        
        # Generate all interest dates up to calc_end_date
        interest_dates = InterestCalculationService.generate_interest_dates(
            start_date, calc_end_date, frequency
        )
        
        # Filter by from_date if specified
        if from_date:
            interest_dates = [d for d in interest_dates if d >= from_date]
        
        # Calculate interest for dates that don't have transactions yet
        pending_interests = []
        for interest_date in interest_dates:
            # Skip if date is outside boundaries
            if interest_date < start_date:
                continue
            if end_date and interest_date > end_date:
                continue
            
            if interest_date in existing_dates:
                continue  # Already recorded
            
            # Calculate interest based on asset type
            if is_recurring_deposit:
                # For RD: Calculate cumulative interest on all monthly installments
                # up to this interest date
                
                # Use compound interest for at_maturity, simple interest for periodic payments
                use_compound = (frequency == "at_maturity")
                compounding_freq = metadata.get("compounding_frequency", "quarterly") if use_compound else "quarterly"
                
                # Determine the effective start date for calculation
                # If from_date is specified, calculate interest only for the period from from_date to interest_date
                calc_start_date = start_date
                interest_before_from_date = 0.0
                
                # Calculate interest from asset start to interest_date
                interest_amount = InterestCalculationService.calculate_rd_interest(
                    monthly_installment, interest_rate, start_date, interest_date,
                    use_compound=use_compound, compounding_frequency=compounding_freq
                )
                
                # If from_date is specified and is after start_date, subtract interest accrued before from_date
                if from_date and from_date > start_date:
                    # Calculate interest from start to from_date
                    interest_before_from_date = InterestCalculationService.calculate_rd_interest(
                        monthly_installment, interest_rate, start_date, from_date,
                        use_compound=use_compound, compounding_frequency=compounding_freq
                    )
                    interest_amount -= interest_before_from_date
                    calc_start_date = from_date
                
                # Subtract previously paid interest (if any)
                # Get all previous interest transactions
                prev_interest_dates = [d for d in existing_dates if d < interest_date]
                if prev_interest_dates:
                    # Calculate total interest up to last payment date
                    last_paid_date = max(prev_interest_dates)
                    previously_paid_interest = InterestCalculationService.calculate_rd_interest(
                        monthly_installment, interest_rate, start_date, last_paid_date,
                        use_compound=use_compound, compounding_frequency=compounding_freq
                    )
                    interest_amount -= previously_paid_interest
                
                days = (interest_date - calc_start_date).days
                
                if use_compound:
                    description = f"Interest for RD at maturity (compounded {compounding_freq})"
                else:
                    description = f"Interest for RD {frequency} period"
                
                metadata_principal = monthly_installment
            else:
                # For FD/Bond: Calculate interest on fixed principal
                if frequency == "at_maturity":
                    # For at_maturity, use compound interest (compounded quarterly by default)
                    # Get compounding frequency from metadata, default to quarterly
                    compounding_freq = metadata.get("compounding_frequency", "quarterly")
                    
                    if end_date:
                        calc_end = end_date
                    else:
                        calc_end = interest_date
                    
                    # Determine start date for calculation
                    calc_start_date = start_date
                    
                    # Calculate interest from start_date to calc_end
                    interest_amount = InterestCalculationService.calculate_compound_interest(
                        principal, interest_rate, start_date, calc_end, compounding_freq
                    )
                    
                    # If from_date is specified and is after start_date, subtract interest before from_date
                    if from_date and from_date > start_date:
                        interest_before_from_date = InterestCalculationService.calculate_compound_interest(
                            principal, interest_rate, start_date, from_date, compounding_freq
                        )
                        interest_amount -= interest_before_from_date
                        calc_start_date = from_date
                    
                    days = (calc_end - calc_start_date).days
                    
                    # Skip if days is negative or zero
                    if days <= 0:
                        continue
                    
                    description = f"Interest at maturity (compounded {compounding_freq})"
                else:
                    # For periodic interest payments, use simple interest
                    # Calculate from last interest date or start date
                    prev_dates = [d for d in interest_dates if d < interest_date and d >= start_date]
                    if prev_dates:
                        prev_date = max(prev_dates)
                    else:
                        prev_date = start_date
                    days = (interest_date - prev_date).days
                    
                    # Skip if days is negative or zero (shouldn't happen but safeguard)
                    if days <= 0:
                        continue
                    
                    interest_amount = InterestCalculationService.calculate_simple_interest(
                        principal, interest_rate, days
                    )
                    description = f"Interest for {frequency} period"
                
                metadata_principal = principal
            
            # Ensure interest amount is not negative
            if interest_amount < 0:
                continue
            
            pending_interests.append({
                "date": interest_date,
                "amount": round(interest_amount, 2),
                "description": description,
                "metadata": {
                    "principal": metadata_principal,
                    "rate": interest_rate,
                    "days": days,
                    "frequency": frequency,
                    "is_recurring_deposit": is_recurring_deposit
                }
            })
        
        return pending_interests
    
    @staticmethod
    async def generate_interest_transactions(
        asset: Asset,
        db: AsyncSession,
        from_date: Optional[date] = None,
        to_date: Optional[date] = None,
        auto_commit: bool = False
    ) -> List[Transaction]:
        """
        Generate and save interest transactions for an asset.
        
        Args:
            asset: Asset to generate interest for
            db: Database session
            from_date: Start of date range
            to_date: End of date range
            auto_commit: Whether to commit transactions immediately
        
        Returns:
            List of created Transaction objects
        """
        pending_interests = await InterestCalculationService.calculate_pending_interest(
            asset, db, from_date, to_date
        )
        
        created_transactions = []
        for interest_data in pending_interests:
            transaction = Transaction(
                asset_id=asset.id,
                date=interest_data["date"],
                type="interest",
                amount=interest_data["amount"],
                description=interest_data["description"],
                transaction_metadata=interest_data.get("metadata")
            )
            db.add(transaction)
            created_transactions.append(transaction)
        
        if auto_commit:
            await db.commit()
            for t in created_transactions:
                await db.refresh(t)
        else:
            await db.flush()
            for t in created_transactions:
                await db.refresh(t)
        
        return created_transactions
