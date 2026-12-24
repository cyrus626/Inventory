import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { salesApi } from "@/api/sales";
import { warehousesApi } from "@/api/warehouses";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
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
import { useAuth } from "@/context/AuthContext";
import { useDebounce } from "@/hooks/useDebounce";
import { useResourceList } from "@/hooks/useResource";
import { endOfDayUtc, startOfDayUtc } from "@/lib/format";

import { buildSaleColumns } from "./salesColumns";

const PAGE_SIZE = 15;
const columns = buildSaleColumns();

export default function SalesPage() {
  const { hasRole } = useAuth();
  const canSell = hasRole("manager", "staff");

  const [search, setSearch] = useState("");
  const [warehouseId, setWarehouseId] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(search);

  const warehouses = useResourceList("warehouses", warehousesApi);

  // Wraps a state setter so that changing any filter also returns to page 1.
  const filter = (setter) => (value) => {
    setter(value);
    setPage(0);
  };

  const params = {
    search: debouncedSearch.trim() || undefined,
    warehouse_id: warehouseId === "all" ? undefined : Number(warehouseId),
    status: status === "all" ? undefined : status,
    date_from: dateFrom ? startOfDayUtc(dateFrom) : undefined,
    date_to: dateTo ? endOfDayUtc(dateTo) : undefined,
    skip: page * PAGE_SIZE,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["sales", "list", params],
    queryFn: () => salesApi.list(params),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales"
        description="Every sale, newest first."
        action={
          canSell && (
            <Button asChild>
              <Link to="/new-sale">
                <Plus className="size-4" />
                New sale
              </Link>
            </Button>
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div className="space-y-2">
          <Label htmlFor="search">Receipt number</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search"
              className="pl-9"
              placeholder="S-000012"
              value={search}
              onChange={(event) => filter(setSearch)(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Location</Label>
          <WarehouseSelect
            value={warehouseId}
            onChange={filter(setWarehouseId)}
            warehouses={warehouses.data}
            allLabel="All locations"
          />
        </div>

        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={status} onValueChange={filter(setStatus)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="voided">Voided</SelectItem>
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

      <DataTable
        columns={columns}
        data={data?.items}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No sales match your filters."
      />

      {data && data.total > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
      )}
    </div>
  );
}