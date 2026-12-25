import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { getMe, login as loginRequest } from "@/api/auth";
import { setUnauthorizedHandler } from "@/api/client";
import { toast } from "sonner";
import { clearToken, getToken, setToken } from "@/lib/token";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  // If a token is saved, we are "loading" until we learn who it belongs to.
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // When any request gets a 401, forget the user and any cached data.
  // When any request gets a 401, forget the user and any cached data.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      queryClient.clear();
      // The id stops several simultaneous 401s from showing several toasts.
      toast.info("Your session has expired. Please sign in again.", { id: "session-expired" });
    });
  }, [queryClient]);

  // On first load (including a page refresh): restore the session from the saved token.
  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    getMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const { access_token } = await loginRequest(email, password);
    setToken(access_token);
    const me = await getMe();
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    queryClient.clear(); // so the next person to log in never sees the previous person's data
  }, [queryClient]);

  // Same rule as the backend: Admin passes every check.
  // hasRole("manager") is true for managers and admins; hasRole() is true for admins only.
  const hasRole = useCallback(
    (...roles) => Boolean(user) && (user.role === "admin" || roles.includes(user.role)),
    [user],
  );

  // Re-reads the logged-in user from the server (used after editing the profile).
  const refreshUser = useCallback(async () => {
    setUser(await getMe());
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, hasRole, refreshUser }),
    [user, loading, login, logout, hasRole, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}