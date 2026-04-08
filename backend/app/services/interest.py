import datetime
from typing import Optional


def pro_rata_interest(principal: float, rate: float, days: int) -> float:
    """Calculate simple pro-rata interest: principal × rate × days / 365"""
    return round(principal * rate / 100 * days / 365, 2)


def quarterly_compounding_maturity(principal: float, rate: float, years: float) -> float:
    """Calculate maturity amount with quarterly compounding.
    maturity_amount = principal × (1 + rate/4)^(4 × years)
    Returns the interest earned (maturity_amount - principal).
    """
    quarterly_rate = rate / 100 / 4
    periods = 4 * years
    maturity_amount = principal * ((1 + quarterly_rate) ** periods)
    return round(maturity_amount - principal, 2)


def rd_total_interest(
    monthly_installment: float,
    rate: float,
    tenure_months: int,
    start_date: datetime.date,
) -> float:
    """Calculate total RD interest.
    Each monthly installment earns interest from its deposit date to maturity.
    """
    maturity_date = start_date + datetime.timedelta(days=tenure_months * 30)
    total_interest = 0.0
    for month in range(tenure_months):
        deposit_date = start_date + datetime.timedelta(days=month * 30)
        days = (maturity_date - deposit_date).days
        if days > 0:
            interest = pro_rata_interest(monthly_installment, rate, days)
            total_interest += interest
    return round(total_interest, 2)


def calculate_periodic_interest(
    principal: float,
    rate: float,
    payout_frequency: str,
    start_date: datetime.date,
    end_date: datetime.date,
) -> list[dict]:
    """Calculate interest periods for periodic payouts.
    Returns a list of {period_start, period_end, days, interest} dicts.
    """
    if payout_frequency == "at_maturity":
        years = (end_date - start_date).days / 365
        interest = quarterly_compounding_maturity(principal, rate, years)
        return [
            {
                "period_start": start_date,
                "period_end": end_date,
                "days": (end_date - start_date).days,
                "interest": interest,
            }
        ]

    freq_months = {
        "monthly": 1,
        "quarterly": 3,
        "semi_annually": 6,
        "annually": 12,
    }
    months = freq_months.get(payout_frequency, 3)

    periods = []
    current = start_date
    while current < end_date:
        period_end = _add_months(current, months)
        if period_end > end_date:
            period_end = end_date
        days = (period_end - current).days
        if days > 0:
            interest = pro_rata_interest(principal, rate, days)
            periods.append(
                {
                    "period_start": current,
                    "period_end": period_end,
                    "days": days,
                    "interest": interest,
                }
            )
        current = period_end

    return periods


def _add_months(date: datetime.date, months: int) -> datetime.date:
    month = date.month - 1 + months
    year = date.year + month // 12
    month = month % 12 + 1
    day = min(date.day, _days_in_month(year, month))
    return datetime.date(year, month, day)


def _days_in_month(year: int, month: int) -> int:
    if month == 12:
        return (datetime.date(year + 1, 1, 1) - datetime.date(year, 12, 1)).days
    return (datetime.date(year, month + 1, 1) - datetime.date(year, month, 1)).days
