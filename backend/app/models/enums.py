import enum

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    STAFF = "staff"
    VIEWER = "viewer"

class MovementType(str, enum.Enum):
    IN = "in"                      # received from a supplier
    OUT = "out"                    # used, given out, damaged
    ADJUSTMENT = "adjustment"      # stock-take correction
    TRANSFER_IN = "transfer_in"
    TRANSFER_OUT = "transfer_out"
    SALE = "sale"                  # sold to a customer
    SALE_RETURN = "sale_return"    # put back because a sale was voided

class SaleStatus(str, enum.Enum):
    COMPLETED = "completed"
    VOIDED = "voided"

class PaymentMethod(str, enum.Enum):
    CASH = "cash"
    TRANSFER = "transfer"
    CARD = "card"
    OTHER = "other"