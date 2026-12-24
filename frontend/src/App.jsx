import { Route, Routes } from "react-router-dom";

import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import CategoriesPage from "@/pages/categories/CategoriesPage";
import CustomerDetailPage from "@/pages/customers/CustomerDetailPage";
import CustomersPage from "@/pages/customers/CustomersPage";
import DashboardPage from "@/pages/DashboardPage";
import LoginPage from "@/pages/LoginPage";
import MovementsPage from "@/pages/movements/MovementsPage";
import NotFoundPage from "@/pages/NotFoundPage";
import ProductDetailPage from "@/pages/products/ProductDetailPage";
import ProductsPage from "@/pages/products/ProductsPage";
import ProfilePage from "@/pages/ProfilePage";
import NewSalePage from "@/pages/sales/NewSalePage";
import SaleDetailPage from "@/pages/sales/SaleDetailPage";
import SalesPage from "@/pages/sales/SalesPage";
import LowStockPage from "@/pages/stock/LowStockPage";
import StockPage from "@/pages/stock/StockPage";
import SuppliersPage from "@/pages/suppliers/SuppliersPage";
import UsersPage from "@/pages/users/UsersPage";
import WarehousesPage from "@/pages/warehouses/WarehousesPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:productId" element={<ProductDetailPage />} />
          <Route path="stock" element={<StockPage />} />
          <Route path="movements" element={<MovementsPage />} />
          <Route path="low-stock" element={<LowStockPage />} />
          <Route path="sales" element={<SalesPage />} />
          <Route path="sales/:saleId" element={<SaleDetailPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:customerId" element={<CustomerDetailPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="suppliers" element={<SuppliersPage />} />
          <Route path="warehouses" element={<WarehousesPage />} />
          <Route path="profile" element={<ProfilePage />} />

          {/* Manager, staff and admin can make sales; viewers can't */}
          <Route element={<ProtectedRoute roles={["manager", "staff"]} />}>
            <Route path="new-sale" element={<NewSalePage />} />
          </Route>

          {/* Admin only: roles={[]} means no role passes except admin */}
          <Route element={<ProtectedRoute roles={[]} />}>
            <Route path="users" element={<UsersPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}