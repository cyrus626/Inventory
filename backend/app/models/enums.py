import enum

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    STAFF = "staff"
    VIEWER = "viewer"

class MovementType(str, enum.Enum):
    IN = "in"                           # recieved from supplier
    OUT = "out"                         # sold, used, issued
    ADJUSTMENT = "adjustment"           # stock-take correction, damaged, loss
    TRANSFER_IN = "transfer_in"
    TRANSFER_OUT = "transfer_out"