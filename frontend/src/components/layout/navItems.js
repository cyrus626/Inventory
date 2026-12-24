import {
  Contact,
  History,
  Layers,
  LayoutDashboard,
  Package,
  Receipt,
  ShoppingCart,
  Tags,
  TriangleAlert,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";

// roles: undefined = every logged-in user
//        []        = admin only
//        ["manager", "staff"] = those roles and admin (same rule as hasRole in AuthContext)
export const navGroups = [
  {
    label: "Overview",
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Inventory",
    items: [
      { to: "/products", label: "Products", icon: Package },
      { to: "/stock", label: "Stock", icon: Layers },
      { to: "/movements", label: "Movements", icon: History },
      { to: "/low-stock", label: "Low stock", icon: TriangleAlert },
    ],
  },
  {
    label: "Sales",
    items: [
      { to: "/new-sale", label: "New sale", icon: ShoppingCart, roles: ["manager", "staff"] },
      { to: "/sales", label: "Sales", icon: Receipt },
      { to: "/customers", label: "Customers", icon: Contact },
    ],
  },
  {
    label: "Setup",
    items: [
      { to: "/categories", label: "Categories", icon: Tags },
      { to: "/suppliers", label: "Suppliers", icon: Truck },
      { to: "/warehouses", label: "Warehouses", icon: Warehouse },
    ],
  },
  {
    label: "Administration",
    items: [{ to: "/users", label: "Users", icon: Users, roles: [] }],
  },
];