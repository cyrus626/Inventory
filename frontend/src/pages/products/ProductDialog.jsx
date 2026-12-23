import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { categoriesApi } from "@/api/categories";
import { productsApi } from "@/api/products";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useResourceList, useResourceMutations } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";

// Money and counts are kept as text while typing, and converted on submit.
const money = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount like 150 or 150.50");

const schema = z.object({
  sku: z
    .string()
    .trim()
    .min(2, "SKU must be at least 2 characters")
    .max(50, "SKU must be at most 50 characters"),
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(150, "Name must be at most 150 characters"),
  barcode: z.string().trim().max(50, "Barcode must be at most 50 characters"),
  description: z.string().trim().max(500, "Description must be at most 500 characters"),
  unit: z.string().trim().min(1, "Unit is required").max(20, "Unit must be at most 20 characters"),
  cost_price: money,
  selling_price: money,
  reorder_level: z.string().trim().regex(/^\d+$/, "Enter a whole number, 0 or more"),
  category_id: z.string().min(1, "Choose a category"),
  supplier_id: z.string(), // "none" means no supplier
  is_active: z.boolean(),
});

function ProductForm({ product, onDone }) {
  const { create, update } = useResourceMutations("products", productsApi, "Product");
  const categories = useResourceList("categories", categoriesApi);
  const suppliers = useResourceList("suppliers", suppliersApi);
  const [serverError, setServerError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      sku: product?.sku ?? "",
      name: product?.name ?? "",
      barcode: product?.barcode ?? "",
      description: product?.description ?? "",
      unit: product?.unit ?? "pcs",
      cost_price: product?.cost_price ?? "0.00",
      selling_price: product?.selling_price ?? "0.00",
      reorder_level: String(product?.reorder_level ?? 0),
      category_id: product ? String(product.category.id) : "",
      supplier_id: product?.supplier ? String(product.supplier.id) : "none",
      is_active: product?.is_active ?? true,
    },
  });

  async function onSubmit(values) {
    setServerError("");
    const body = {
      sku: values.sku,
      name: values.name,
      barcode: values.barcode || null,
      description: values.description || null,
      unit: values.unit,
      cost_price: values.cost_price,
      selling_price: values.selling_price,
      reorder_level: Number(values.reorder_level),
      category_id: Number(values.category_id),
      supplier_id: values.supplier_id === "none" ? null : Number(values.supplier_id),
    };
    try {
      if (product) {
        await update.mutateAsync({ id: product.id, body: { ...body, is_active: values.is_active } });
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
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="SKU" id="sku" error={errors.sku}>
          <Input id="sku" {...register("sku")} />
        </FormField>
        <FormField label="Barcode (optional)" id="barcode" error={errors.barcode}>
          <Input id="barcode" {...register("barcode")} />
        </FormField>
      </div>

      <FormField label="Name" id="name" error={errors.name}>
        <Input id="name" {...register("name")} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Category" id="category_id" error={errors.category_id}>
          <Controller
            control={control}
            name="category_id"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="category_id" className="w-full">
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.data?.map((category) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {categories.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">Create a category first.</p>
          )}
        </FormField>

        <FormField label="Supplier" id="supplier_id" error={errors.supplier_id}>
          <Controller
            control={control}
            name="supplier_id"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="supplier_id" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No supplier</SelectItem>
                  {suppliers.data?.map((supplier) => (
                    <SelectItem key={supplier.id} value={String(supplier.id)}>
                      {supplier.name}
                      {!supplier.is_active && " (inactive)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Cost price" id="cost_price" error={errors.cost_price}>
          <Input id="cost_price" inputMode="decimal" {...register("cost_price")} />
        </FormField>
        <FormField label="Selling price" id="selling_price" error={errors.selling_price}>
          <Input id="selling_price" inputMode="decimal" {...register("selling_price")} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Unit" id="unit" error={errors.unit}>
          <Input id="unit" placeholder="pcs, kg, box..." {...register("unit")} />
        </FormField>
        <FormField label="Reorder level" id="reorder_level" error={errors.reorder_level}>
          <Input id="reorder_level" inputMode="numeric" {...register("reorder_level")} />
        </FormField>
      </div>

      <FormField label="Description (optional)" id="description" error={errors.description}>
        <Textarea id="description" rows={3} {...register("description")} />
      </FormField>

      {product && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label htmlFor="is_active">Active</Label>
                <p className="text-sm text-muted-foreground">
                  Inactive products keep their history but can't be moved.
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

export default function ProductDialog({ open, onOpenChange, product }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{product ? "Edit product" : "New product"}</DialogTitle>
          <DialogDescription>The items you keep in stock.</DialogDescription>
        </DialogHeader>
        <ProductForm product={product} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}