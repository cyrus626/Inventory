from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.exceptions import AppError, ConflictError, NotFoundError
from app.routers import (
    auth,
    categories,
    customers,
    products,
    reports,
    sales,
    stock,
    suppliers,
    users,
    warehouses,
)

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(AppError)
async def handle_app_error(request: Request, exc: AppError):
    """Turn the plain errors raised by services into proper HTTP responses."""
    if isinstance(exc, NotFoundError):
        code = 404
    elif isinstance(exc, ConflictError):
        code = 409
    else:  # BusinessRuleError, InsufficientStockError
        code = 400
    return JSONResponse(status_code=code, content={"detail": exc.message})

for router in (
    auth.router,
    users.router,
    categories.router,
    suppliers.router,
    warehouses.router,
    products.router,
    stock.router,
    reports.router,
    customers.router,
    sales.router,
):
    app.include_router(router)

@app.get("/health")
def health_check():
    return {"status": "ok"}

