import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { customersApi } from "@/api/customers";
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
import { Textarea } from "@/components/ui/textarea";
import { useResourceMutations } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(150, "Name must be at most 150 characters"),
  phone: z.string().trim().max(30, "Phone must be at most 30 characters"),
  email: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\S+@\S+\.\S+$/.test(value), "Enter a valid email"),
  address: z.string().trim().max(255, "Address must be at most 255 characters"),
  notes: z.string().trim().max(500, "Notes must be at most 500 characters"),
  is_active: z.boolean(),
});

function CustomerForm({ customer, onSaved, onDone }) {
  const { create, update } = useResourceMutations("customers", customersApi, "Customer");
  const [serverError, setServerError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      email: customer?.email ?? "",
      address: customer?.address ?? "",
      notes: customer?.notes ?? "",
      is_active: customer?.is_active ?? true,
    },
  });

  async function onSubmit(values) {
    setServerError("");
    const body = {
      name: values.name,
      phone: values.phone || null,
      email: values.email || null,
      address: values.address || null,
      notes: values.notes || null,
    };
    try {
      const saved = customer
        ? await update.mutateAsync({ id: customer.id, body: { ...body, is_active: values.is_active } })
        : await create.mutateAsync(body);
      onSaved?.(saved);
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Phone" id="phone" error={errors.phone}>
          <Input id="phone" inputMode="tel" {...register("phone")} />
        </FormField>
        <FormField label="Email" id="email" error={errors.email}>
          <Input id="email" type="email" {...register("email")} />
        </FormField>
      </div>

      <FormField label="Address" id="address" error={errors.address}>
        <Input id="address" {...register("address")} />
      </FormField>

      <FormField label="Notes" id="notes" error={errors.notes}>
        <Textarea id="notes" rows={3} {...register("notes")} />
      </FormField>

      {customer && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label htmlFor="is_active">Active</Label>
                <p className="text-sm text-muted-foreground">
                  Inactive customers keep their history but can't be picked for new sales.
                </p>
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

export default function CustomerDialog({ open, onOpenChange, customer, onSaved }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{customer ? "Edit customer" : "New customer"}</DialogTitle>
          <DialogDescription>The people and businesses you sell to.</DialogDescription>
        </DialogHeader>
        <CustomerForm customer={customer} onSaved={onSaved} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}