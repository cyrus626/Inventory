class AppError(Exception):
    """Base class for errors that services raise on purpose."""

    def __init__(self, message: str):
        self.message = message
        super().__init__(message)


class NotFoundError(AppError):
    """The thing you asked for doesn't exist."""


class ConflictError(AppError):
    """Duplicate value, or the item is still in use."""


class BusinessRuleError(AppError):
    """The request is valid but breaks a business rule."""


class InsufficientStockError(BusinessRuleError):
    """Not enough stock to complete the action."""