import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { salesApi } from "@/api/sales";
import { stockApi } from "@/api/stock";
import { warehousesApi } from "@/api/warehouses";
import CustomerPicker from "@/components/common/CustomerPicker";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import ProductPicker from "@/components/common/ProductPicker";
import WarehouseSelect from "@/components/common/WarehouseSelect";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useResourceList } from "@/hooks/useResource";
import { getErrorMessage } from "@/lib/errors";
import { formatMoney } from "@/lib/format";
import { isMoney, toCents } from "@/lib/money";
import { PAYMENT_METHODS } from "@/lib/sales";
import { cn } from "@/lib/utils";
import CustomerDialog from "@/pages/customers/CustomerDialog";

// Shows how many are in stock at the chosen location, and warns when the quantity is too high.
function StockHint({ product, warehouseId, quantity }) {
  const level = useQuery({
    // Same key shape as the stock dialog, so the two share their cached answers.
    queryKey: ["stock", "levels", "current", String(product.id), warehouseId],
    queryFn: () =>
      stockApi.levels({ product_id: product.id, warehouse_id: warehouseId, limit: 1 }),
    enabled: Boolean(warehouseId),
  });

  if (!warehouseId || !level.data) return null;
  const available = level.data.items[0]?.quantity ?? 0;
  const tooMany = Number(quantity) > available;

  return (
    <p
      className={cn(
        "text-xs",
        tooMany ? "text-red-600 dark:text-red-400" : "text-muted-foreground",
      )}
    >
      {tooMany ? `Only ${available} ${product.unit} here` : `${available} ${product.unit} here`}
    </p>
  );
}

export default function NewSalePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [lines, setLines] = useState([]); // [{ product, quantity }], quantity kept as text while typing
  const [locationId, setLocationId] = useState("");
  const [customer, setCustomer] = useState(null); // null = walk-in
  const [payment, setPayment] = useState("cash");
  const [discount, setDiscount] = useState("");
  const [note, setNote] = useState("");
  const [serverError, setServerError] = useState("");
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);

  const warehouses = useResourceList("warehouses", warehousesApi, { only_active: true });
  const locations = (warehouses.data ?? []).filter((warehouse) => warehouse.is_sales_point);
  // With only one place to sell from, there's nothing to choose.
  const locationValue = locationId || (locations.length === 1 ? String(locations[0].id) : "");

  const mutation = useMutation({
    mutationFn: salesApi.create,
    onSuccess: (sale) => {
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success(`Sale ${sale.receipt_number} recorded`);
      navigate(`/sales/${sale.id}`);
    },
  });

  function addProduct(product) {
    setLines((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) {
        return current.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: String((Number(line.quantity) || 0) + 1) }
            : line,
        );
      }
      return [...current, { product, quantity: "1" }];
    });
  }

  function updateQuantity(productId, value) {
    setLines((current) =>
      current.map((line) => (line.product.id === productId ? { ...line, quantity: value } : line)),
    );
  }

  function removeLine(productId) {
    setLines((current) => current.filter((line) => line.product.id !== productId));
  }

  // ----- totals, in cents -----
  const subtotalCents = lines.reduce(
    (sum, line) => sum + toCents(line.product.selling_price) * (Number(line.quantity) || 0),
    0,
  );
  const discountOk = discount.trim() === "" || isMoney(discount);
  const discountCents = discountOk && discount.trim() !== "" ? toCents(discount) : 0;
  const totalCents = subtotalCents - discountCents;

  const problems = [];
  if (!locationValue) problems.push("Choose where you are selling from");
  if (lines.length === 0) problems.push("Add at least one product");
  if (lines.some((line) => !/^[1-9]\d*$/.test(line.quantity))) {
    problems.push("Every quantity must be a whole number above 0");
  }
  if (!discountOk) problems.push("Enter the discount like 50 or 50.00");
  else if (discountCents > subtotalCents) problems.push("The discount can't be more than the subtotal");

  async function completeSale() {
    setServerError("");
    try {
      await mutation.mutateAsync({
        warehouse_id: Number(locationValue),
        customer_id: customer?.id ?? null,
        payment_method: payment,
        discount: discount.trim() || "0.00",
        note: note.trim() || null,
        items: lines.map((line) => ({
          product_id: line.product.id,
          quantity: Number(line.quantity),
        })),
      });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  const rows = lines.map((line) => ({ ...line, id: line.product.id }));

  const columns = [
    {
      key: "product",
      header: "Product",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.product.name}</p>
          <p className="font-mono text-xs text-muted-foreground">{row.product.sku}</p>
          <StockHint product={row.product} warehouseId={locationValue} quantity={row.quantity} />
        </div>
      ),
    },
    {
      key: "price",
      header: "Price",
      className: "hidden sm:table-cell",
      cell: (row) => formatMoney(row.product.selling_price),
    },
    {
      key: "quantity",
      header: "Qty",
      className: "w-28",
      cell: (row) => (
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={row.quantity}
          onChange={(event) => updateQuantity(row.id, event.target.value)}
          className="w-24"
        />
      ),
    },
    {
      key: "total",
      header: "Total",
      className: "text-right",
      cell: (row) =>
        formatMoney((toCents(row.product.selling_price) * (Number(row.quantity) || 0)) / 100),
    },
    {
      key: "remove",
      header: "",
      className: "w-12",
      cell: (row) => (
        <Button variant="ghost" size="icon" onClick={() => removeLine(row.id)}>
          <Trash2 className="size-4" />
          <span className="sr-only">Remove</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="New sale" description="Add the products, then complete the sale." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ProductPicker
            value=""
            placeholder="Search a product to add"
            onChange={(_, product) => product && addProduct(product)}
          />
          <DataTable
            columns={columns}
            data={rows}
            emptyMessage="No products yet. Search above to add some."
          />
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Sale details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="location">Sell from</Label>
              <WarehouseSelect
                id="location"
                value={locationValue}
                onChange={setLocationId}
                warehouses={locations}
                placeholder="Choose a location"
              />
              {warehouses.data && locations.length === 0 && (
                <p className="text-sm text-destructive">
                  No location can sell yet. Turn on "Can sell from here" for one on the
                  Warehouses page.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Customer</Label>
              <CustomerPicker
                customer={customer}
                onChange={setCustomer}
                onCreateNew={() => setCustomerDialogOpen(true)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="payment">Payment</Label>
                <Select value={payment} onValueChange={setPayment}>
                  <SelectTrigger id="payment" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method.value} value={method.value}>
                        {method.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="discount">Discount</Label>
                <Input
                  id="discount"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={discount}
                  onChange={(event) => setDiscount(event.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">Note (optional)</Label>
              <Input
                id="note"
                maxLength={255}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>

            <dl className="space-y-1 border-t pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatMoney(subtotalCents / 100)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Discount</dt>
                <dd>-{formatMoney(discountCents / 100)}</dd>
              </div>
              <div className="flex justify-between pt-2 text-lg font-semibold">
                <dt>Total</dt>
                <dd>{formatMoney(Math.max(totalCents, 0) / 100)}</dd>
              </div>
            </dl>

            {serverError && <p className="text-sm text-destructive">{serverError}</p>}

            <Button
              className="w-full"
              size="lg"
              disabled={problems.length > 0 || mutation.isPending}
              onClick={completeSale}
            >
              {mutation.isPending ? "Saving..." : "Complete sale"}
            </Button>
            {problems.length > 0 && (
              <p className="text-center text-sm text-muted-foreground">{problems[0]}</p>
            )}
            <p className="text-center text-xs text-muted-foreground">
              Prices are taken from the product list when the sale is saved.
            </p>
          </CardContent>
        </Card>
      </div>

      <CustomerDialog
        open={customerDialogOpen}
        onOpenChange={setCustomerDialogOpen}
        customer={null}
        onSaved={setCustomer}
      />
    </div>
  );
}