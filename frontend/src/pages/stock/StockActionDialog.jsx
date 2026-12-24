import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { stockApi } from "@/api/stock";
import { warehousesApi } from "@/api/warehouses";
import FormField from "@/components/common/FormField";
import ProductPicker from "@/components/common/ProductPicker";
import WarehouseSelect from "@/components/common/WarehouseSelect";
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
import { useResourceList } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";

// ----- validation pieces -----
const text = (max) => z.string().trim().max(max, `Must be at most ${max} characters`);
const productField = z.string().min(1, "Choose a product");
const warehouseField = z.string().min(1, "Choose a warehouse");
const positiveInt = z.string().trim().regex(/^[1-9]\d*$/, "Enter a whole number greater than 0");

// ----- what differs between the four actions -----
const MODES = {
  receive: {
    title: "Receive stock",
    description: "Record goods arriving in a warehouse.",
    submit: "Receive",
    success: "Stock received",
    action: stockApi.receive,
    schema: z.object({
      product_id: productField,
      warehouse_id: warehouseField,
      quantity: positiveInt,
      reference: text(100),
      note: text(255),
    }),
    toBody: (v) => ({
      product_id: Number(v.product_id),
      warehouse_id: Number(v.warehouse_id),
      quantity: Number(v.quantity),
      reference: v.reference || null,
      note: v.note || null,
    }),
  },
  issue: {
    title: "Issue stock",
    description: "Goods leaving for a reason other than a sale (used, given out, damaged). For sales, use New sale.",
    submit: "Issue",
    success: "Stock issued",
    action: stockApi.issue,
    schema: z.object({
      product_id: productField,
      warehouse_id: warehouseField,
      quantity: positiveInt,
      reference: text(100),
      note: text(255),
    }),
    toBody: (v) => ({
      product_id: Number(v.product_id),
      warehouse_id: Number(v.warehouse_id),
      quantity: Number(v.quantity),
      reference: v.reference || null,
      note: v.note || null,
    }),
  },
  adjust: {
    title: "Adjust stock",
    description: "After a stock-take, enter what you physically counted.",
    submit: "Adjust",
    success: "Stock adjusted",
    action: stockApi.adjust,
    schema: z.object({
      product_id: productField,
      warehouse_id: warehouseField,
      counted_quantity: z.string().trim().regex(/^\d+$/, "Enter a whole number, 0 or more"),
      note: z
        .string()
        .trim()
        .min(3, "Give a reason (at least 3 characters)")
        .max(255, "Must be at most 255 characters"),
    }),
    toBody: (v) => ({
      product_id: Number(v.product_id),
      warehouse_id: Number(v.warehouse_id),
      counted_quantity: Number(v.counted_quantity),
      note: v.note,
    }),
  },
  transfer: {
    title: "Transfer stock",
    description: "Move stock from one warehouse to another.",
    submit: "Transfer",
    success: "Stock transferred",
    action: stockApi.transfer,
    schema: z
      .object({
        product_id: productField,
        from_warehouse_id: z.string().min(1, "Choose the source warehouse"),
        to_warehouse_id: z.string().min(1, "Choose the destination warehouse"),
        quantity: positiveInt,
        note: text(255),
      })
      .refine((v) => v.from_warehouse_id !== v.to_warehouse_id, {
        message: "Choose two different warehouses",
        path: ["to_warehouse_id"],
      }),
    toBody: (v) => ({
      product_id: Number(v.product_id),
      from_warehouse_id: Number(v.from_warehouse_id),
      to_warehouse_id: Number(v.to_warehouse_id),
      quantity: Number(v.quantity),
      note: v.note || null,
    }),
  },
};

function StockActionForm({ mode, initialProduct, onDone }) {
  const config = MODES[mode];
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState("");
  const [product, setProduct] = useState(initialProduct); // the full product, for its unit

  // Only active warehouses can receive or send stock.
  const warehouses = useResourceList("warehouses", warehousesApi, { only_active: true });

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(config.schema),
    defaultValues: {
      product_id: initialProduct ? String(initialProduct.id) : "",
      warehouse_id: "",
      from_warehouse_id: "",
      to_warehouse_id: "",
      quantity: "",
      counted_quantity: "",
      reference: "",
      note: "",
    },
  });

  // "How many are there right now?" for the product and source warehouse picked so far.
  // It's only a hint: the server makes the real decision when you submit.
  const productId = watch("product_id");
  const sourceWarehouseId = watch(mode === "transfer" ? "from_warehouse_id" : "warehouse_id");
  const level = useQuery({
    queryKey: ["stock", "levels", "current", productId, sourceWarehouseId],
    queryFn: () =>
      stockApi.levels({ product_id: productId, warehouse_id: sourceWarehouseId, limit: 1 }),
    enabled: mode !== "receive" && Boolean(productId) && Boolean(sourceWarehouseId),
  });
  const inStock = level.data ? (level.data.items[0]?.quantity ?? 0) : null;

  const mutation = useMutation({
    mutationFn: config.action,
    onSuccess: () => {
      // Every stock query starts with "stock", so this refreshes levels, history and low-stock.
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      toast.success(config.success);
    },
  });

  async function onSubmit(values) {
    setServerError("");
    try {
      await mutation.mutateAsync(config.toBody(values));
      onDone();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  const warehouseSelect = (name, label, error) => (
    <FormField label={label} id={name} error={error}>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <WarehouseSelect
            id={name}
            value={field.value}
            onChange={field.onChange}
            warehouses={warehouses.data}
          />
        )}
      />
    </FormField>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label="Product" id="product_id" error={errors.product_id}>
        <Controller
          control={control}
          name="product_id"
          render={({ field }) => (
            <ProductPicker
              id="product_id"
              initialProduct={initialProduct}
              value={field.value}
              onChange={(id, picked) => {
                field.onChange(id);
                setProduct(picked);
              }}
            />
          )}
        />
      </FormField>

      {mode === "transfer" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {warehouseSelect("from_warehouse_id", "From", errors.from_warehouse_id)}
          {warehouseSelect("to_warehouse_id", "To", errors.to_warehouse_id)}
        </div>
      ) : (
        warehouseSelect("warehouse_id", "Warehouse", errors.warehouse_id)
      )}

      {inStock !== null && (
        <p className="text-sm text-muted-foreground">
          {mode === "adjust" ? "Current count" : "Available"}: {inStock} {product?.unit}
        </p>
      )}

      {mode === "adjust" ? (
        <FormField label="Counted quantity" id="counted_quantity" error={errors.counted_quantity}>
          <Input id="counted_quantity" inputMode="numeric" {...register("counted_quantity")} />
        </FormField>
      ) : (
        <FormField label="Quantity" id="quantity" error={errors.quantity}>
          <Input id="quantity" inputMode="numeric" {...register("quantity")} />
        </FormField>
      )}

      {(mode === "receive" || mode === "issue") && (
        <FormField label="Reference (optional)" id="reference" error={errors.reference}>
          <Input
            id="reference"
            placeholder={mode === "receive" ? "Delivery note or PO number" : "Invoice or order number"}
            {...register("reference")}
          />
        </FormField>
      )}

      <FormField
        label={mode === "adjust" ? "Reason" : "Note (optional)"}
        id="note"
        error={errors.note}
      >
        <Input id="note" {...register("note")} />
      </FormField>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : config.submit}
        </Button>
      </DialogFooter>
    </form>
  );
}

// `mode` is one of: receive, issue, adjust, transfer
export default function StockActionDialog({ mode, open, onOpenChange, initialProduct=null }) {
  const config = MODES[mode];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{config.title}</DialogTitle>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>
        <StockActionForm key={mode} mode={mode} initialProduct={initialProduct} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}