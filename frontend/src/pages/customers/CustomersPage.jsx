import { keepPreviousData } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { customersApi } from "@/api/customers";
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

import CustomerDialog from "./CustomerDialog";

const PAGE_SIZE = 15;

export default function CustomersPage() {
  const { hasRole } = useAuth();
  const canCreate = hasRole("manager", "staff");
  const canEdit = hasRole("manager");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(search);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const params = {
    search: debouncedSearch.trim() || undefined,
    is_active: status === "all" ? undefined : status === "active",
    skip: page * PAGE_SIZE,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, error, refetch } = useResourceList("customers", customersApi, params, {
    placeholderData: keepPreviousData,
  });

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(customer) {
    setEditing(customer);
    setDialogOpen(true);
  }

  const columns = [
    {
      key: "name",
      header: "Name",
      cell: (row) => (
        <Link to={`/customers/${row.id}`} className="font-medium hover:underline">
          {row.name}
        </Link>
      ),
    },
    { key: "phone", header: "Phone", cell: (row) => row.phone ?? "-" },
    { key: "email", header: "Email", className: "hidden md:table-cell", cell: (row) => row.email ?? "-" },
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
        title="Customers"
        description="The people and businesses you sell to."
        action={
          canCreate && (
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              New customer
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by name, phone or email"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
          />
        </div>

        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(0);
          }}
        >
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
        emptyMessage="No customers match your search."
      />

      {data && data.total > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
      )}

      <CustomerDialog open={dialogOpen} onOpenChange={setDialogOpen} customer={editing} />
    </div>
  );
}