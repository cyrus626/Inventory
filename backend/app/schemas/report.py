from decimal import Decimal

from pydantic import BaseModel

class DailyActivity(BaseModel):
    date: str
    received: int
    issued: int

class DashboardSummary(BaseModel):
    total_products: int
    total_units: int
    low_stock_count: int
    out_of_stock_count: int
    sales_today_count: int
    sales_month_count: int
    # Only managers and admins get these; everyone else gets null.
    stock_value_cost: Decimal | None = None
    stock_value_retail: Decimal | None = None
    potential_margin: Decimal | None = None
    revenue_today: Decimal | None = None
    revenue_month: Decimal | None = None
    profit_today: Decimal | None = None
    profit_month: Decimal | None = None
    activity: list[DailyActivity]