import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Ban, Printer } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import { salesApi } from "@/api/sales";
import DataTable from "@/components/common/DataTable";
import SaleStatusBadge from "@/components/common/SaleStatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime, formatMoney } from "@/lib/format";
import { paymentLabel } from "@/lib/sales";

import VoidSaleDialog from "./VoidSaleDialog";

function BackLink() {
  return (
    <Button variant="ghost" size="sm" asChild className="print:hidden">
      <Link to="/sales">
        <ArrowLeft className="size-4" />
        Sales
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

export default function SaleDetailPage() {
  const { saleId } = useParams();
  const { hasRole } = useAuth();
  const isManager = hasRole("manager");
  const [voidOpen, setVoidOpen] = useState(false);

  const sale = useQuery({
    queryKey: ["sales", "detail", saleId],
    queryFn: () => salesApi.get(saleId),
  });

  if (sale.isLoading) return <Skeleton className="h-64 w-full" />;

  if (sale.error) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-destructive">{getErrorMessage(sale.error)}</p>
      </div>
    );
  }

  const s = sale.data;
  const voided = s.status === "voided";
  const margin =
    s.profit != null && Number(s.total) > 0
      ? `${((Number(s.profit) / Number(s.total)) * 100).toFixed(1)}%`
      : "-";

  const itemColumns = [
    {
      key: "product",
      header: "Product",
      cell: (row) => (
        <div>
          <Link to={`/products/${row.product.id}`} className="font-medium hover:underline">
            {row.product.name}
          </Link>
          <p className="font-mono text-xs text-muted-foreground">{row.product.sku}</p>
        </div>
      ),
    },
    {
      key: "quantity",
      header: "Qty",
      className: "text-right",
      cell: (row) => `${row.quantity} ${row.product.unit}`,
    },
    {
      key: "price",
      header: "Price",
      className: "hidden text-right sm:table-cell",
      cell: (row) => formatMoney(row.unit_price),
    },
    {
      key: "total",
      header: "Total",
      className: "text-right",
      cell: (row) => formatMoney(row.line_total),
    },
  ];

  return (
    <div className="space-y-6">
      <BackLink />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{s.receipt_number}</h1>
            <SaleStatusBadge status={s.status} />
          </div>
          <p className="text-sm text-muted-foreground">{formatDateTime(s.created_at)}</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" />
            Print
          </Button>
          {isManager && !voided && (
            <Button variant="outline" onClick={() => setVoidOpen(true)}>
              <Ban className="size-4" />
              Void sale
            </Button>
          )}
        </div>
      </div>

      {voided && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm">
          Voided {s.voided_at && formatDateTime(s.voided_at)}
          {s.voided_by && ` by ${s.voided_by.full_name}`}. Reason: {s.void_reason}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <DataTable columns={itemColumns} data={s.items} />
              <dl className="ml-auto w-full max-w-xs space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{formatMoney(s.subtotal)}</dd>
                </div>
                {Number(s.discount) > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Discount</dt>
                    <dd>-{formatMoney(s.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t pt-2 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatMoney(s.total)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-4">
                <Detail label="Customer">
                  {s.customer ? (
                    <Link to={`/customers/${s.customer.id}`} className="hover:underline">
                      {s.customer.name}
                    </Link>
                  ) : (
                    "Walk-in"
                  )}
                </Detail>
                <Detail label="Sold from">{s.warehouse.name}</Detail>
                <Detail label="Payment">{paymentLabel(s.payment_method)}</Detail>
                <Detail label="Sold by">{s.sold_by.full_name}</Detail>
                {s.note && <Detail label="Note">{s.note}</Detail>}
              </dl>
            </CardContent>
          </Card>

          {s.profit != null && (
            <Card className="print:hidden">
              <CardHeader>
                <CardTitle>Profit</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-4">
                  <Detail label="Cost of the goods">{formatMoney(s.total_cost)}</Detail>
                  <Detail label="Profit">{formatMoney(s.profit)}</Detail>
                  <Detail label="Margin">{margin}</Detail>
                </dl>
                {voided && (
                  <p className="mt-4 text-xs text-muted-foreground">
                    This sale is voided, so it doesn't count towards your profit.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <VoidSaleDialog open={voidOpen} onOpenChange={setVoidOpen} sale={s} />
    </div>
  );
}