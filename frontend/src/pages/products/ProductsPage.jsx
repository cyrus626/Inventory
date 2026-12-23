import { keepPreviousData } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { categoriesApi } from "@/api/categories";
import { productsApi } from "@/api/products";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import RowActions from "@/components/common/RowActions";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { formatMoney } from "@/lib/format";

import ProductDialog from "./ProductDialog";

const PAGE_SIZE = 10;

export default function ProductsPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("manager");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(search);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const categories = useResourceList("categories", categoriesApi);

  // undefined values are left out of the URL, so "all" simply means "no filter".
  const params = {
    search: debouncedSearch.trim() || undefined,
    category_id: category === "all" ? undefined : Number(category),
    is_active: status === "all" ? undefined : status === "active",
    skip: page * PAGE_SIZE,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, error, refetch } = useResourceList("products", productsApi, params, {
    placeholderData: keepPreviousData, // keep showing the old page while the next one loads
  });

  // Any filter change goes back to the first page.
  function changeSearch(value) {
    setSearch(value);
    setPage(0);
  }
  function changeCategory(value) {
    setCategory(value);
    setPage(0);
  }
  function changeStatus(value) {
    setStatus(value);
    setPage(0);
  }

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(product) {
    setEditing(product);
    setDialogOpen(true);
  }

  const columns = [
    {
      key: "sku",
      header: "SKU",
      cell: (row) => <span className="font-mono text-xs">{row.sku}</span>,
    },
    {
      key: "name",
      header: "Name",
      cell: (row) => (
        <Link to={`/products/${row.id}`} className="font-medium hover:underline">
          {row.name}
        </Link>
      ),
    },
    {
      key: "category",
      header: "Category",
      className: "hidden md:table-cell",
      cell: (row) => row.category.name,
    },
    {
      key: "price",
      header: "Price",
      cell: (row) => formatMoney(row.selling_price),
    },
    {
      key: "reorder",
      header: "Reorder at",
      className: "hidden lg:table-cell",
      cell: (row) => row.reorder_level,
    },
    { key: "status", header: "Status", cell: (row) => <StatusBadge active={row.is_active} /> },
  ];
  if (canEdit) {
    columns.push({
      key: "actions",
      header: "",
      className: "w-16",
      cell: (row) => <RowActions onEdit={() => openEdit(row)} />,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Everything you keep in stock."
        action={
          canEdit && (
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              New product
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by name, SKU or barcode"
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
          />
        </div>

        <Select value={category} onValueChange={changeCategory}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.data?.map((item) => (
              <SelectItem key={item.id} value={String(item.id)}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={changeStatus}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="all">All</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={data?.items}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No products match your filters."
      />

      {data && data.total > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
      )}

      <ProductDialog open={dialogOpen} onOpenChange={setDialogOpen} product={editing} />
    </div>
  );
}