import { useQuery } from "@tanstack/react-query";
import {
  Banknote,
  Boxes,
  Package,
  PackageX,
  ShoppingCart,
  Tag,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";

import { reportsApi } from "@/api/reports";
import { stockApi } from "@/api/stock";
import DataTable from "@/components/common/DataTable";
import MovementBadge from "@/components/common/MovementBadge";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const DAYS = 14;

const chartConfig = {
  received: { label: "Received", color: "#16a34a" },
  issued: { label: "Issued", color: "#dc2626" },
};

const shortDay = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const canSeeMoney = hasRole("manager");

  // All three keys start with "stock", so every stock action refreshes this page too.
  const summary = useQuery({
    queryKey: ["stock", "summary", DAYS],
    queryFn: () => reportsApi.summary({ days: DAYS }),
  });
  const low = useQuery({ queryKey: ["stock", "low"], queryFn: stockApi.low });
  const recent = useQuery({
    queryKey: ["stock", "movements", { limit: 8 }],
    queryFn: () => stockApi.movements({ limit: 8 }),
  });

  const data = summary.data;
  const chartData = data?.activity.map((day) => ({ ...day, label: shortDay(day.date) }));
  const hasActivity = data?.activity.some((day) => day.received > 0 || day.issued > 0);

  // DataTable keys its rows by `id`, which the low-stock rows don't have, so we add one.
  const lowRows = low.data?.slice(0, 5).map((item) => ({ ...item, id: item.product.id }));

  const lowColumns = [
    {
      key: "product",
      header: "Product",
      cell: (row) => (
        <Link to={`/products/${row.product.id}`} className="font-medium hover:underline">
          {row.product.name}
        </Link>
      ),
    },
    {
      key: "quantity",
      header: "In stock",
      className: "text-right",
      cell: (row) => (
        <span
          className={cn("font-medium", row.total_quantity === 0 && "text-red-600 dark:text-red-400")}
        >
          {row.total_quantity} {row.product.unit}
        </span>
      ),
    },
    {
      key: "reorder",
      header: "Reorder at",
      className: "text-right",
      cell: (row) => row.reorder_level,
    },
  ];

  const recentColumns = [
    {
      key: "date",
      header: "Date",
      className: "whitespace-nowrap",
      cell: (row) => formatDateTime(row.created_at),
    },
    {
      key: "product",
      header: "Product",
      cell: (row) => (
        <Link to={`/products/${row.product.id}`} className="font-medium hover:underline">
          {row.product.name}
        </Link>
      ),
    },
    {
      key: "warehouse",
      header: "Warehouse",
      className: "hidden md:table-cell",
      cell: (row) => row.warehouse.name,
    },
    { key: "type", header: "Type", cell: (row) => <MovementBadge type={row.movement_type} /> },
    {
      key: "change",
      header: "Change",
      className: "text-right",
      cell: (row) => (
        <span
          className={cn(
            "font-medium",
            row.quantity_change > 0
              ? "text-green-600 dark:text-green-400"
              : "text-red-600 dark:text-red-400",
          )}
        >
          {row.quantity_change > 0 ? "+" : ""}
          {row.quantity_change}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user.full_name}`}
        description="Here's where your stock stands."
      />

      {summary.error && (
        <div className="flex items-center justify-between gap-3 rounded-md border p-4">
          <p className="text-sm text-destructive">{getErrorMessage(summary.error)}</p>
          <Button variant="outline" onClick={() => summary.refetch()}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active products"
          icon={Package}
          to="/products"
          isLoading={summary.isLoading}
          value={data?.total_products}
        />
        <StatCard
          title="Units in stock"
          icon={Boxes}
          to="/stock"
          isLoading={summary.isLoading}
          value={data?.total_units}
        />
        <StatCard
          title="Low stock"
          icon={TriangleAlert}
          to="/low-stock"
          tone={data?.low_stock_count > 0 ? "warning" : "default"}
          hint="At or below the reorder level"
          isLoading={summary.isLoading}
          value={data?.low_stock_count}
        />
        <StatCard
          title="Out of stock"
          icon={PackageX}
          tone={data?.out_of_stock_count > 0 ? "danger" : "default"}
          hint="Nothing left in any warehouse"
          isLoading={summary.isLoading}
          value={data?.out_of_stock_count}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Sales today"
          icon={ShoppingCart}
          to="/sales"
          hint={data ? `${data.sales_month_count} this month` : undefined}
          isLoading={summary.isLoading}
          value={data?.sales_today_count}
        />
        {canSeeMoney && (
          <>
            <StatCard
              title="Revenue today"
              icon={Banknote}
              isLoading={summary.isLoading}
              value={data?.revenue_today != null && formatMoney(data.revenue_today)}
            />
            <StatCard
              title="Profit today"
              icon={TrendingUp}
              tone={Number(data?.profit_today) < 0 ? "danger" : "default"}
              hint="Sales minus the cost of what was sold"
              isLoading={summary.isLoading}
              value={data?.profit_today != null && formatMoney(data.profit_today)}
            />
            <StatCard
              title="Revenue this month"
              icon={Banknote}
              hint={
                data?.profit_month != null ? `Profit ${formatMoney(data.profit_month)}` : undefined
              }
              isLoading={summary.isLoading}
              value={data?.revenue_month != null && formatMoney(data.revenue_month)}
            />
          </>
        )}
      </div>

      {canSeeMoney && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Stock value (cost)"
            icon={Wallet}
            hint="What the stock on hand cost you"
            isLoading={summary.isLoading}
            value={data?.stock_value_cost != null && formatMoney(data.stock_value_cost)}
          />
          <StatCard
            title="Stock value (retail)"
            icon={Tag}
            hint="What it earns at listed prices"
            isLoading={summary.isLoading}
            value={data?.stock_value_retail != null && formatMoney(data.stock_value_retail)}
          />
          <StatCard
            title="Potential margin"
            icon={TrendingUp}
            hint="Retail minus cost. Not actual profit."
            isLoading={summary.isLoading}
            value={data?.potential_margin != null && formatMoney(data.potential_margin)}
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Stock activity</CardTitle>
            <CardDescription>Units received and issued, last {DAYS} days</CardDescription>
          </CardHeader>
          <CardContent>
            {summary.isLoading ? (
              <div className="h-64 animate-pulse rounded-md bg-muted" />
            ) : !hasActivity ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                No stock movements in the last {DAYS} days.
              </p>
            ) : (
              <ChartContainer config={chartConfig} className="h-64 w-full">
                <BarChart data={chartData}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="received" fill="var(--color-received)" radius={4} />
                  <Bar dataKey="issued" fill="var(--color-issued)" radius={4} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="space-y-1.5">
              <CardTitle>Needs restocking</CardTitle>
              <CardDescription>
                {low.data
                  ? `Showing ${lowRows.length} of ${low.data.length}`
                  : "Products at or below their reorder level"}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/low-stock">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={lowColumns}
              data={lowRows}
              isLoading={low.isLoading}
              error={low.error}
              onRetry={low.refetch}
              emptyMessage="Nothing needs restocking."
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="space-y-1.5">
            <CardTitle>Recent movements</CardTitle>
            <CardDescription>The latest changes to your stock</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/movements">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={recentColumns}
            data={recent.data?.items}
            isLoading={recent.isLoading}
            error={recent.error}
            onRetry={recent.refetch}
            emptyMessage="No movements yet."
          />
        </CardContent>
      </Card>
    </div>
  );
}