import { useQuery } from "@tanstack/react-query";
import { PackagePlus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { stockApi } from "@/api/stock";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

import StockActionDialog from "./StockActionDialog";

export default function LowStockPage() {
  const { hasRole } = useAuth();
  const canReceive = hasRole("manager", "staff");
  const [dialog, setDialog] = useState({ open: false, product: null });

  const low = useQuery({ queryKey: ["stock", "low"], queryFn: stockApi.low });

  // DataTable keys its rows by `id`, which these rows don't have, so we add one.
  const rows = low.data?.map((item) => ({ ...item, id: item.product.id }));

  const columns = [
    {
      key: "product",
      header: "Product",
      cell: (row) => (
        <div>
          <Link to={`/products/${row.product.id}`} className="font-medium hover:underline">
            {row.product.name}
          </Link>
          <p className="font-mono text-xs text-muted-foreground">{row.product.sku}</p>
        </div>
      ),
    },
    {
      key: "quantity",
      header: "In stock",
      className: "text-right",
      cell: (row) => (
        <span
          className={cn("font-medium", row.total_quantity === 0 && "text-red-600 dark:text-red-400")}
        >
          {row.total_quantity} {row.product.unit}
        </span>
      ),
    },
    {
      key: "reorder",
      header: "Reorder at",
      className: "hidden sm:table-cell text-right",
      cell: (row) => row.reorder_level,
    },
    {
      key: "gap",
      header: "Gap",
      className: "hidden md:table-cell text-right",
      cell: (row) =>
        row.total_quantity < row.reorder_level
          ? `${row.reorder_level - row.total_quantity} ${row.product.unit} short`
          : "At the level",
    },
  ];
  if (canReceive) {
    columns.push({
      key: "actions",
      header: "",
      className: "w-28",
      cell: (row) => (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDialog({ open: true, product: row.product })}
          >
            <PackagePlus className="size-4" />
            Receive
          </Button>
        </div>
      ),
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Low stock"
        description={
          low.data
            ? `${low.data.length} product${low.data.length === 1 ? "" : "s"} at or below the reorder level, lowest first.`
            : "Products at or below their reorder level."
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        isLoading={low.isLoading}
        error={low.error}
        onRetry={low.refetch}
        emptyMessage="Nothing needs restocking."
      />

      <StockActionDialog
        mode="receive"
        initialProduct={dialog.product}
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
      />
    </div>
  );
}