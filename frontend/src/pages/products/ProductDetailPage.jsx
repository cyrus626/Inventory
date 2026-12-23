import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import { productsApi } from "@/api/products";
import { stockApi } from "@/api/stock";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/errors";
import { formatMoney } from "@/lib/format";

import ProductDialog from "./ProductDialog";

function BackLink() {
  return (
    <Button variant="ghost" size="sm" asChild>
      <Link to="/products">
        <ArrowLeft className="size-4" />
        Products
      </Link>
    </Button>
  );
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

export default function ProductDetailPage() {
  const { productId } = useParams();
  const { hasRole } = useAuth();
  const canEdit = hasRole("manager");
  const [editOpen, setEditOpen] = useState(false);

  const product = useQuery({
    queryKey: ["products", "detail", productId],
    queryFn: () => productsApi.get(productId),
  });
  const levels = useQuery({
    queryKey: ["stock", "levels", { productId }],
    queryFn: () => stockApi.levels({ product_id: productId, limit: 200 }),
  });

  if (product.isLoading) return <Skeleton className="h-64 w-full" />;

  if (product.error) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-destructive">{getErrorMessage(product.error)}</p>
      </div>
    );
  }

  const p = product.data;
  const stockRows = levels.data?.items ?? [];
  const totalQuantity = stockRows.reduce((sum, row) => sum + row.quantity, 0);
  const isLow = p.reorder_level > 0 && totalQuantity <= p.reorder_level;

  const stockColumns = [
    { key: "warehouse", header: "Warehouse", cell: (row) => row.warehouse.name },
    { key: "quantity", header: "Quantity", className: "text-right", cell: (row) => `${row.quantity} ${p.unit}` },
  ];

  return (
    <div className="space-y-6">
      <BackLink />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{p.name}</h1>
            <StatusBadge active={p.is_active} />
          </div>
          <p className="font-mono text-sm text-muted-foreground">{p.sku}</p>
        </div>
        {canEdit && (
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" />
            Edit
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Category">{p.category.name}</Detail>
              <Detail label="Supplier">{p.supplier?.name ?? "-"}</Detail>
              <Detail label="Selling price">{formatMoney(p.selling_price)}</Detail>
              {canEdit && <Detail label="Cost price">{formatMoney(p.cost_price)}</Detail>}
              <Detail label="Unit">{p.unit}</Detail>
              <Detail label="Reorder level">{p.reorder_level}</Detail>
              <Detail label="Barcode">{p.barcode ?? "-"}</Detail>
            </dl>
            {p.description && <p className="mt-4 text-sm text-muted-foreground">{p.description}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Stock
              <span className="flex items-center gap-2 text-base font-normal">
                {isLow && <Badge variant="destructive">Low stock</Badge>}
                Total: {totalQuantity} {p.unit}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={stockColumns}
              data={stockRows}
              isLoading={levels.isLoading}
              error={levels.error}
              onRetry={levels.refetch}
              emptyMessage="No stock recorded yet."
            />
          </CardContent>
        </Card>
      </div>

      <ProductDialog open={editOpen} onOpenChange={setEditOpen} product={p} />
    </div>
  );
}