import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";

// <ProtectedRoute />                  any logged-in user
// <ProtectedRoute roles={["manager"]} />  manager or admin
// <ProtectedRoute roles={[]} />       admin only
export default function ProtectedRoute({ roles }) {
  const { user, loading, hasRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="p-8 text-muted-foreground">Loading...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (roles && !hasRole(...roles)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}