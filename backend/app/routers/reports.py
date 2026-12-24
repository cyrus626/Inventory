from fastapi import APIRouter, Query

from app.dependencies import CurrentUser, DbSession
from app.models import UserRole
from app.schemas.report import DashboardSummary
from app.services import report_service

router = APIRouter(prefix="/reports", tags=["reports"])

# Everything that reveals costs, revenue or profit. Managers and admins only.
MONEY_FIELDS = (
    "stock_value_cost",
    "stock_value_retail",
    "potential_margin",
    "revenue_today",
    "revenue_month",
    "profit_today",
    "profit_month",
)

@router.get("/summary", response_model=DashboardSummary)
def summary(db: DbSession, user: CurrentUser, days: int = Query(14, ge=1, le=90)):
    data = report_service.dashboard_summary(db, days)

    if user.role in (UserRole.ADMIN, UserRole.MANAGER):
        data["potential_margin"] = data["stock_value_retail"] - data["stock_value_cost"]
    else:
        # These never leave the server for anyone else.
        for field in MONEY_FIELDS:
            data[field] = None

    return data