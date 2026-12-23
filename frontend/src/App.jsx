import { Route, Routes } from "react-router-dom";

import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "@/components/ProtectedRoute";

import CategoriesPage from "@/pages/categories/CategoriesPage";
import DashboardPage from "@/pages/DashboardPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import PlaceholderPage from "@/pages/PlaceholderPage";
import ProductDetailPage from "@/pages/products/ProductDetailPage";
import ProductsPage from "@/pages/products/ProductsPage";
import SuppliersPage from "@/pages/suppliers/SuppliersPage";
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
          <Route path="stock" element={<PlaceholderPage title="Stock" />} />
          <Route path="movements" element={<PlaceholderPage title="Movements" />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="suppliers" element={<SuppliersPage />} />
          <Route path="warehouses" element={<WarehousesPage />} />
          <Route path="profile" element={<PlaceholderPage title="Profile" />} />

          {/* Admin only: roles={[]} means no role passes except admin */}
          <Route element={<ProtectedRoute roles={[]} />}>
            <Route path="users" element={<PlaceholderPage title="Users" />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}