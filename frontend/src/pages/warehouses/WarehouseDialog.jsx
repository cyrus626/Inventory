import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { warehousesApi } from "@/api/warehouses";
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
    .max(100, "Name must be at most 100 characters"),
  address: z.string().trim().max(255, "Address must be at most 255 characters"),
  is_sales_point: z.boolean(),
  is_active: z.boolean(),
});

function WarehouseForm({ warehouse, onDone }) {
  const { create, update } = useResourceMutations("warehouses", warehousesApi, "Warehouse");
  const [serverError, setServerError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: warehouse?.name ?? "",
      address: warehouse?.address ?? "",
      is_active: warehouse?.is_active ?? true,
      is_sales_point: warehouse?.is_sales_point ?? true,
    },
  });

  async function onSubmit(values) {
    setServerError("");
    const body = {
      name: values.name,
      address: values.address || null,
      is_sales_point: values.is_sales_point,
    };
    try {
      if (warehouse) {
        await update.mutateAsync({ id: warehouse.id, body: { ...body, is_active: values.is_active } });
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

      <FormField label="Address" id="address" error={errors.address}>
        <Input id="address" {...register("address")} />
      </FormField>

      <Controller
        control={control}
        name="is_sales_point"
        render={({ field }) => (
          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <Label htmlFor="is_sales_point">Can sell from here</Label>
              <p className="text-sm text-muted-foreground">
                Turn off for storage-only locations.
              </p>
            </div>
            <Switch id="is_sales_point" checked={field.value} onCheckedChange={field.onChange} />
          </div>
        )}
      />

      {warehouse && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label htmlFor="is_active">Active</Label>
                <p className="text-sm text-muted-foreground">
                  Inactive warehouses keep their history but can't receive stock.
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

export default function WarehouseDialog({ open, onOpenChange, warehouse }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{warehouse ? "Edit warehouse" : "New warehouse"}</DialogTitle>
          <DialogDescription>The places where you keep stock.</DialogDescription>
        </DialogHeader>
        <WarehouseForm warehouse={warehouse} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}