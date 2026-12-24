import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, ClipboardCheck, PackageMinus, PackagePlus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { stockApi } from "@/api/stock";
import { warehousesApi } from "@/api/warehouses";
import DataTable from "@/components/common/DataTable";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import ProductPicker from "@/components/common/ProductPicker";
import WarehouseSelect from "@/components/common/WarehouseSelect";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useResourceList } from "@/hooks/useResource";

import StockActionDialog from "./StockActionDialog";

const PAGE_SIZE = 15;

export default function StockPage() {
  const { hasRole } = useAuth();
  const canMove = hasRole("manager", "staff"); // receive, issue, transfer
  const canAdjust = hasRole("manager");

  const [productId, setProductId] = useState("");
  const [warehouseId, setWarehouseId] = useState("all");
  const [page, setPage] = useState(0);
  // `mode` stays set while the dialog closes, so its content doesn't vanish mid-animation.
  const [dialog, setDialog] = useState({ open: false, mode: "receive" });

  const warehouses = useResourceList("warehouses", warehousesApi);

  const params = {
    product_id: productId || undefined,
    warehouse_id: warehouseId === "all" ? undefined : Number(warehouseId),
    skip: page * PAGE_SIZE,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["stock", "levels", params],
    queryFn: () => stockApi.levels(params),
    placeholderData: keepPreviousData,
  });

  const openAction = (mode) => setDialog({ open: true, mode });

  const columns = [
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
    { key: "warehouse", header: "Warehouse", cell: (row) => row.warehouse.name },
    {
      key: "quantity",
      header: "Quantity",
      className: "text-right",
      cell: (row) => `${row.quantity} ${row.product.unit}`,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock"
        description="What you have, and where."
        action={
          (canMove || canAdjust) && (
            <div className="flex flex-wrap gap-2">
              {canMove && (
                <>
                  <Button onClick={() => openAction("receive")}>
                    <PackagePlus className="size-4" />
                    Receive
                  </Button>
                  <Button variant="outline" onClick={() => openAction("issue")}>
                    <PackageMinus className="size-4" />
                    Issue
                  </Button>
                  <Button variant="outline" onClick={() => openAction("transfer")}>
                    <ArrowLeftRight className="size-4" />
                    Transfer
                  </Button>
                </>
              )}
              {canAdjust && (
                <Button variant="outline" onClick={() => openAction("adjust")}>
                  <ClipboardCheck className="size-4" />
                  Adjust
                </Button>
              )}
            </div>
          )
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="w-full sm:w-72">
          <ProductPicker
            allowAll
            value={productId}
            onChange={(id) => {
              setProductId(id);
              setPage(0);
            }}
          />
        </div>
        <WarehouseSelect
          className="w-full sm:w-52"
          value={warehouseId}
          onChange={(value) => {
            setWarehouseId(value);
            setPage(0);
          }}
          warehouses={warehouses.data}
          allLabel="All warehouses"
        />
      </div>

      <DataTable
        columns={columns}
        data={data?.items}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="No stock recorded yet. Use Receive to add some."
      />

      {data && data.total > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
      )}

      <StockActionDialog
        mode={dialog.mode}
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
      />
    </div>
  );
}