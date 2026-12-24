from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Enum, ForeignKey, Index, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base, TimestampMixin
from app.models.enums import PaymentMethod, SaleStatus

class Sale(TimestampMixin, Base):
    __tablename__ = "sales"
    __table_args__ = (
        CheckConstraint("discount >= 0", name="ck_sale_discount_non_negative"),
        CheckConstraint("total >= 0", name="ck_sale_total_non_negative"),
        Index("ix_sales_created_at", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    receipt_number: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    status: Mapped[SaleStatus] = mapped_column(
        Enum(SaleStatus, native_enum=False), default=SaleStatus.COMPLETED, index=True
    )
    payment_method: Mapped[PaymentMethod] = mapped_column(
        Enum(PaymentMethod, native_enum=False), default=PaymentMethod.CASH
    )
    subtotal: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    discount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal("0.00"))
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    note: Mapped[str | None] = mapped_column(String(255))

    voided_at: Mapped[datetime | None]
    void_reason: Mapped[str | None] = mapped_column(String(255))

    customer_id: Mapped[int | None] = mapped_column(
        ForeignKey("customers.id", ondelete="RESTRICT"), index=True
    )
    warehouse_id: Mapped[int] = mapped_column(
        ForeignKey("warehouses.id", ondelete="RESTRICT"), index=True
    )
    sold_by_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))
    voided_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))

    customer: Mapped["Customer | None"] = relationship(back_populates="sales")
    warehouse: Mapped["Warehouse"] = relationship()
    # Two columns point at users, so each relationship must say which one it uses.
    sold_by: Mapped["User"] = relationship(foreign_keys=[sold_by_id])
    voided_by: Mapped["User | None"] = relationship(foreign_keys=[voided_by_id])
    items: Mapped[list["SaleItem"]] = relationship(
        back_populates="sale", cascade="all, delete-orphan", order_by="SaleItem.id"
    )

    @property
    def total_cost(self) -> Decimal:
        """What the goods in this sale cost us, using the costs copied at the time of sale."""
        return sum((item.unit_cost * item.quantity for item in self.items), Decimal("0.00"))

    @property
    def profit(self) -> Decimal:
        return self.total - self.total_cost

class SaleItem(Base):
    __tablename__ = "sale_items"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_sale_item_quantity_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    quantity: Mapped[int]
    # Copied from the product when the sale is made, so later price changes don't rewrite history.
    unit_price: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    unit_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    line_total: Mapped[Decimal] = mapped_column(Numeric(12, 2))

    sale_id: Mapped[int] = mapped_column(ForeignKey("sales.id", ondelete="CASCADE"), index=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="RESTRICT"), index=True
    )

    sale: Mapped["Sale"] = relationship(back_populates="items")
    product: Mapped["Product"] = relationship()