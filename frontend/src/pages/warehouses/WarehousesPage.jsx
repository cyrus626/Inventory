import { Plus } from "lucide-react";
import { useState } from "react";

import { warehousesApi } from "@/api/warehouses";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import RowActions from "@/components/common/RowActions";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useResourceList } from "@/hooks/useResource";

import WarehouseDialog from "./WarehouseDialog";

export default function WarehousesPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("manager");

  const { data, isLoading, error, refetch } = useResourceList("warehouses", warehousesApi);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(warehouse) {
    setEditing(warehouse);
    setDialogOpen(true);
  }

  const columns = [
    { key: "name", header: "Name", cell: (row) => <span className="font-medium">{row.name}</span> },
    { key: "address", header: "Address", className: "hidden md:table-cell", cell: (row) => row.address ?? "-" },
    { key: "sales", header: "Sales point", className: "hidden md:table-cell", cell: (row) => (row.is_sales_point ? "Yes" : "No"),},  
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
        title="Warehouses"
        description="The places where you keep stock."
        action={
          canEdit && (
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              New warehouse
            </Button>
          )
        }
      />

      <DataTable
        columns={columns}
        data={data}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No warehouses yet."
      />

      <WarehouseDialog open={dialogOpen} onOpenChange={setDialogOpen} warehouse={editing} />
    </div>
  );
}