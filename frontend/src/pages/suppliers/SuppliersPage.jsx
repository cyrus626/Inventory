import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { suppliersApi } from "@/api/suppliers";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import RowActions from "@/components/common/RowActions";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useResourceList, useResourceMutations } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";

import SupplierDialog from "./SupplierDialog";

export default function SuppliersPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("manager");

  const { data, isLoading, error, refetch } = useResourceList("suppliers", suppliersApi);
  const { remove } = useResourceMutations("suppliers", suppliersApi, "Supplier");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(supplier) {
    setEditing(supplier);
    setDialogOpen(true);
  }

  async function confirmDelete() {
    try {
      await remove.mutateAsync(deleting.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(null);
    }
  }

  const columns = [
    { key: "name", header: "Name", cell: (row) => <span className="font-medium">{row.name}</span> },
    { key: "email", header: "Email", className: "hidden md:table-cell", cell: (row) => row.email ?? "-" },
    { key: "phone", header: "Phone", className: "hidden lg:table-cell", cell: (row) => row.phone ?? "-" },
    { key: "status", header: "Status", cell: (row) => <StatusBadge active={row.is_active} /> },
  ];
  if (canEdit) {
    columns.push({
      key: "actions",
      header: "",
      className: "w-24",
      cell: (row) => <RowActions onEdit={() => openEdit(row)} onDelete={() => setDeleting(row)} />,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suppliers"
        description="The businesses you buy your products from."
        action={
          canEdit && (
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              New supplier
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
        emptyMessage="No suppliers yet."
      />

      <SupplierDialog open={dialogOpen} onOpenChange={setDialogOpen} supplier={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete supplier?"
        description={`"${deleting?.name}" will be removed. Its products are kept, but will show no supplier.`}
        onConfirm={confirmDelete}
        loading={remove.isPending}
      />
    </div>
  );
}