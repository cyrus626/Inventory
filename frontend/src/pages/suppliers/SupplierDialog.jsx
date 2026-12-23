import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { suppliersApi } from "@/api/suppliers";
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
import { Switch } from "@/components/ui/switch";
import { useResourceMutations } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(150, "Name must be at most 150 characters"),
  email: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\S+@\S+\.\S+$/.test(value), "Enter a valid email"),
  phone: z.string().trim().max(30, "Phone must be at most 30 characters"),
  address: z.string().trim().max(255, "Address must be at most 255 characters"),
  is_active: z.boolean(),
});

function SupplierForm({ supplier, onDone }) {
  const { create, update } = useResourceMutations("suppliers", suppliersApi, "Supplier");
  const [serverError, setServerError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: supplier?.name ?? "",
      email: supplier?.email ?? "",
      phone: supplier?.phone ?? "",
      address: supplier?.address ?? "",
      is_active: supplier?.is_active ?? true,
    },
  });

  async function onSubmit(values) {
    setServerError("");
    const body = {
      name: values.name,
      email: values.email || null,
      phone: values.phone || null,
      address: values.address || null,
    };
    try {
      if (supplier) {
        await update.mutateAsync({ id: supplier.id, body: { ...body, is_active: values.is_active } });
      } else {
        await create.mutateAsync(body);
      }
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label="Name" id="name" error={errors.name}>
        <Input id="name" {...register("name")} />
      </FormField>

      <FormField label="Email" id="email" error={errors.email}>
        <Input id="email" type="email" {...register("email")} />
      </FormField>

      <FormField label="Phone" id="phone" error={errors.phone}>
        <Input id="phone" {...register("phone")} />
      </FormField>

      <FormField label="Address" id="address" error={errors.address}>
        <Input id="address" {...register("address")} />
      </FormField>

      {supplier && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label htmlFor="is_active">Active</Label>
                <p className="text-sm text-muted-foreground">Turn off to retire this supplier.</p>
              </div>
              <Switch id="is_active" checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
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

export default function SupplierDialog({ open, onOpenChange, supplier }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{supplier ? "Edit supplier" : "New supplier"}</DialogTitle>
          <DialogDescription>The businesses you buy your products from.</DialogDescription>
        </DialogHeader>
        <SupplierForm supplier={supplier} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}