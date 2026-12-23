import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { categoriesApi } from "@/api/categories";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import RowActions from "@/components/common/RowActions";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useResourceList, useResourceMutations } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";

import CategoryDialog from "./CategoryDialog";

export default function CategoriesPage() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("manager");

  const { data, isLoading, error, refetch } = useResourceList("categories", categoriesApi);
  const { remove } = useResourceMutations("categories", categoriesApi, "Category");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(category) {
    setEditing(category);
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
    {
      key: "description",
      header: "Description",
      className: "hidden md:table-cell",
      cell: (row) => row.description ?? "-",
    },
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
        title="Categories"
        description="Group your products."
        action={
          canEdit && (
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              New category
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
        emptyMessage="No categories yet."
      />

      <CategoryDialog open={dialogOpen} onOpenChange={setDialogOpen} category={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete category?"
        description={`"${deleting?.name}" will be removed. A category that still has products can't be deleted.`}
        onConfirm={confirmDelete}
        loading={remove.isPending}
      />
    </div>
  );
}