import { KeyRound, Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { usersApi } from "@/api/users";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import RoleBadge from "@/components/common/RoleBadge";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useResourceList } from "@/hooks/useResource";

import ResetPasswordDialog from "./ResetPasswordDialog";
import UserDialog from "./UserDialog";

export default function UsersPage() {
  const { user: me } = useAuth();
  const { data, isLoading, error, refetch } = useResourceList("users", usersApi, { limit: 200 });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(null);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(user) {
    setEditing(user);
    setDialogOpen(true);
  }

  function openReset(user) {
    setResetting(user);
    setResetOpen(true);
  }

  const columns = [
    {
      key: "name",
      header: "Name",
      cell: (row) => (
        <span className="font-medium">
          {row.full_name}
          {row.id === me.id && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
        </span>
      ),
    },
    { key: "email", header: "Email", className: "hidden md:table-cell", cell: (row) => row.email },
    { key: "role", header: "Role", cell: (row) => <RoleBadge role={row.role} /> },
    { key: "status", header: "Status", cell: (row) => <StatusBadge active={row.is_active} /> },
    {
      key: "actions",
      header: "",
      className: "w-24",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
            <Pencil className="size-4" />
            <span className="sr-only">Edit</span>
          </Button>
          <Button variant="ghost" size="icon" onClick={() => openReset(row)}>
            <KeyRound className="size-4" />
            <span className="sr-only">Reset password</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="People who can sign in to the system."
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            New user
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={data}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No users yet."
      />

      <UserDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        user={editing}
        isSelf={editing?.id === me.id}
      />

      <ResetPasswordDialog open={resetOpen} onOpenChange={setResetOpen} user={resetting} />
    </div>
  );
}