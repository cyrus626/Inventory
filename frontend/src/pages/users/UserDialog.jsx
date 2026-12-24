import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { usersApi } from "@/api/users";
import FormField from "@/components/common/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useResourceMutations } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";
import { ROLES } from "@/lib/roles";

const baseFields = {
  full_name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
  role: z.enum(["admin", "manager", "staff", "viewer"]),
};

const createSchema = z.object({
  ...baseFields,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
});

const editSchema = z.object({ ...baseFields, is_active: z.boolean() });

function UserForm({ user, isSelf, onDone }) {
  const { create, update } = useResourceMutations("users", usersApi, "User");
  const [serverError, setServerError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(user ? editSchema : createSchema),
    defaultValues: {
      full_name: user?.full_name ?? "",
      email: user?.email ?? "",
      password: "",
      role: user?.role ?? "staff",
      is_active: user?.is_active ?? true,
    },
  });

  const roleDescription = ROLES.find((item) => item.value === watch("role"))?.description;

  async function onSubmit(values) {
    setServerError("");
    try {
      if (user) {
        await update.mutateAsync({
          id: user.id,
          body: {
            full_name: values.full_name,
            email: values.email,
            role: values.role,
            is_active: values.is_active,
          },
        });
      } else {
        await create.mutateAsync({
          full_name: values.full_name,
          email: values.email,
          password: values.password,
          role: values.role,
        });
      }
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label="Full name" id="full_name" error={errors.full_name}>
        <Input id="full_name" {...register("full_name")} />
      </FormField>

      <FormField label="Email" id="email" error={errors.email}>
        <Input id="email" type="email" autoComplete="off" {...register("email")} />
      </FormField>

      {!user && (
        <FormField label="Password" id="password" error={errors.password}>
          <Input id="password" type="password" autoComplete="new-password" {...register("password")} />
        </FormField>
      )}

      <FormField label="Role" id="role" error={errors.role}>
        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange} disabled={isSelf}>
              <SelectTrigger id="role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((role) => (
                  <SelectItem key={role.value} value={role.value}>
                    {role.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <p className="text-sm text-muted-foreground">{roleDescription}</p>
      </FormField>

      {user && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label htmlFor="is_active">Active</Label>
                <p className="text-sm text-muted-foreground">
                  Inactive users can't sign in, and are signed out straight away.
                </p>
              </div>
              <Switch
                id="is_active"
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSelf}
              />
            </div>
          )}
        />
      )}

      {isSelf && (
        <p className="text-sm text-muted-foreground">
          You can't change your own role or deactivate yourself.
        </p>
      )}

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function UserDialog({ open, onOpenChange, user, isSelf }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{user ? "Edit user" : "New user"}</DialogTitle>
          <DialogDescription>People who can sign in to the system.</DialogDescription>
        </DialogHeader>
        <UserForm user={user} isSelf={isSelf} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}