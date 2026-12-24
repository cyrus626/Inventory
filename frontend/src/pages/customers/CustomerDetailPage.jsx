import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import { customersApi } from "@/api/customers";
import { salesApi } from "@/api/sales";
import DataTable from "@/components/common/DataTable";
import Pagination from "@/components/common/Pagination";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime, formatMoney } from "@/lib/format";
import { buildSaleColumns } from "@/pages/sales/salesColumns";

import CustomerDialog from "./CustomerDialog";

const PAGE_SIZE = 10;
const columns = buildSaleColumns({ showCustomer: false });

function BackLink() {
  return (
    <Button variant="ghost" size="sm" asChild>
      <Link to="/customers">
        <ArrowLeft className="size-4" />
        Customers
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

export default function CustomerDetailPage() {
  const { customerId } = useParams();
  const { hasRole } = useAuth();
  const canEdit = hasRole("manager");
  const [editOpen, setEditOpen] = useState(false);
  const [page, setPage] = useState(0);

  const customer = useQuery({
    queryKey: ["customers", "detail", customerId],
    queryFn: () => customersApi.get(customerId),
  });

  const salesParams = { customer_id: customerId, skip: page * PAGE_SIZE, limit: PAGE_SIZE };
  const sales = useQuery({
    queryKey: ["sales", "customer", salesParams],
    queryFn: () => salesApi.list(salesParams),
    placeholderData: keepPreviousData,
  });

  if (customer.isLoading) return <Skeleton className="h-64 w-full" />;

  if (customer.error) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-destructive">{getErrorMessage(customer.error)}</p>
      </div>
    );
  }

  const c = customer.data;

  return (
    <div className="space-y-6">
      <BackLink />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold">{c.name}</h1>
          <StatusBadge active={c.is_active} />
        </div>
        {canEdit && (
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" />
            Edit
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Purchases" value={c.sales_count} hint="Voided sales aren't counted" />
        <StatCard title="Total spent" value={formatMoney(c.total_spent)} />
        <StatCard
          title="Last purchase"
          value={c.last_purchase_at ? formatDateTime(c.last_purchase_at) : "Never"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-4">
              <Detail label="Phone">{c.phone ?? "-"}</Detail>
              <Detail label="Email">{c.email ?? "-"}</Detail>
              <Detail label="Address">{c.address ?? "-"}</Detail>
              {c.notes && <Detail label="Notes">{c.notes}</Detail>}
            </dl>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Purchase history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <DataTable
              columns={columns}
              data={sales.data?.items}
              isLoading={sales.isLoading}
              error={sales.error}
              onRetry={sales.refetch}
              emptyMessage="No purchases yet."
            />
            {sales.data && sales.data.total > 0 && (
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={sales.data.total}
                onPageChange={setPage}
              />
            )}
          </CardContent>
        </Card>
      </div>

      <CustomerDialog open={editOpen} onOpenChange={setEditOpen} customer={c} />
    </div>
  );
}