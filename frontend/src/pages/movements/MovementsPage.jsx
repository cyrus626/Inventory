import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";

import { stockApi } from "@/api/stock";
import { warehousesApi } from "@/api/warehouses";
import DataTable from "@/components/common/DataTable";
import MovementBadge from "@/components/common/MovementBadge";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import ProductPicker from "@/components/common/ProductPicker";
import WarehouseSelect from "@/components/common/WarehouseSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useResourceList } from "@/hooks/useResource";
import { endOfDayUtc, formatDateTime, startOfDayUtc } from "@/lib/format";
import { MOVEMENT_TYPES } from "@/lib/movements";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

export default function MovementsPage() {
  const [productId, setProductId] = useState("");
  const [warehouseId, setWarehouseId] = useState("all");
  const [type, setType] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(0);

  const warehouses = useResourceList("warehouses", warehousesApi);

  // Wraps a state setter so that changing any filter also returns to page 1.
  const filter = (setter) => (value) => {
    setter(value);
    setPage(0);
  };

  const hasFilters =
    productId !== "" || warehouseId !== "all" || type !== "all" || dateFrom !== "" || dateTo !== "";

  function clearFilters() {
    setProductId("");
    setWarehouseId("all");
    setType("all");
    setDateFrom("");
    setDateTo("");
    setPage(0);
  }

  const params = {
    product_id: productId || undefined,
    warehouse_id: warehouseId === "all" ? undefined : Number(warehouseId),
    movement_type: type === "all" ? undefined : type,
    date_from: dateFrom ? startOfDayUtc(dateFrom) : undefined,
    date_to: dateTo ? endOfDayUtc(dateTo) : undefined,
    skip: page * PAGE_SIZE,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["stock", "movements", params],
    queryFn: () => stockApi.movements(params),
    placeholderData: keepPreviousData,
  });

  const columns = [
    {
      key: "date",
      header: "Date",
      className: "whitespace-nowrap",
      cell: (row) => formatDateTime(row.created_at),
    },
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
      key: "warehouse",
      header: "Warehouse",
      className: "hidden md:table-cell",
      cell: (row) => row.warehouse.name,
    },
    { key: "type", header: "Type", cell: (row) => <MovementBadge type={row.movement_type} /> },
    {
      key: "change",
      header: "Change",
      className: "text-right",
      cell: (row) => (
        <span
          className={cn(
            "font-medium",
            row.quantity_change > 0
              ? "text-green-600 dark:text-green-400"
              : "text-red-600 dark:text-red-400",
          )}
        >
          {row.quantity_change > 0 ? "+" : ""}
          {row.quantity_change}
        </span>
      ),
    },
    {
      key: "details",
      header: "Reference / note",
      className: "hidden lg:table-cell",
      cell: (row) => [row.reference, row.note].filter(Boolean).join(" - ") || "-",
    },
    {
      key: "by",
      header: "By",
      className: "hidden md:table-cell",
      cell: (row) => row.performed_by.full_name,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Movements" description="Every change to your stock, newest first." />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div className="space-y-2">
          <Label>Product</Label>
          <ProductPicker allowAll value={productId} onChange={filter(setProductId)} />
        </div>

        <div className="space-y-2">
          <Label>Warehouse</Label>
          <WarehouseSelect
            value={warehouseId}
            onChange={filter(setWarehouseId)}
            warehouses={warehouses.data}
            allLabel="All warehouses"
          />
        </div>

        <div className="space-y-2">
          <Label>Type</Label>
          <Select value={type} onValueChange={filter(setType)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {MOVEMENT_TYPES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="date_from">From</Label>
          <Input
            id="date_from"
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(event) => filter(setDateFrom)(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="date_to">To</Label>
          <Input
            id="date_to"
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(event) => filter(setDateTo)(event.target.value)}
          />
        </div>
      </div>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters}>
          Clear filters
        </Button>
      )}

      <DataTable
        columns={columns}
        data={data?.items}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No movements match your filters."
      />

      {data && data.total > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
      )}
    </div>
  );
}