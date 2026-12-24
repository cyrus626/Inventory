import { Link } from "react-router-dom";

import SaleStatusBadge from "@/components/common/SaleStatusBadge";
import { formatDateTime, formatMoney } from "@/lib/format";
import { paymentLabel } from "@/lib/sales";
import { cn } from "@/lib/utils";

export function buildSaleColumns({ showCustomer = true } = {}) {
  const columns = [
    {
      key: "receipt",
      header: "Receipt",
      cell: (row) => (
        <Link to={`/sales/${row.id}`} className="font-medium hover:underline">
          {row.receipt_number}
        </Link>
      ),
    },
    {
      key: "date",
      header: "Date",
      className: "whitespace-nowrap",
      cell: (row) => formatDateTime(row.created_at),
    },
  ];

  if (showCustomer) {
    columns.push({
      key: "customer",
      header: "Customer",
      className: "hidden md:table-cell",
      cell: (row) => row.customer?.name ?? "Walk-in",
    });
  }

  columns.push(
    {
      key: "warehouse",
      header: "Location",
      className: "hidden lg:table-cell",
      cell: (row) => row.warehouse.name,
    },
    {
      key: "payment",
      header: "Payment",
      className: "hidden lg:table-cell",
      cell: (row) => paymentLabel(row.payment_method),
    },
    {
      key: "total",
      header: "Total",
      className: "text-right",
      cell: (row) => (
        <span className={cn(row.status === "voided" && "text-muted-foreground line-through")}>
          {formatMoney(row.total)}
        </span>
      ),
    },
    { key: "status", header: "Status", cell: (row) => <SaleStatusBadge status={row.status} /> },
  );

  return columns;
}