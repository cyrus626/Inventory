import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import ErrorBoundary from "@/components/ErrorBoundary";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

import { navGroups } from "./navItems";
import SidebarNav from "./SidebarNav";
import Topbar from "./Topbar";

const pages = [...navGroups.flatMap((group) => group.items), { to: "/profile", label: "Profile" }];

// "/sales/12" belongs to "Sales", so we take the longest menu path the address starts with.
function titleFor(pathname) {
  if (pathname === "/") return "Dashboard";
  const match = pages
    .filter(
      (page) => page.to !== "/" && (pathname === page.to || pathname.startsWith(`${page.to}/`)),
    )
    .sort((a, b) => b.to.length - a.to.length)[0];
  return match ? match.label : "Page not found";
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = `${titleFor(pathname)} | Inventory`;
  }, [pathname]);

  return (
    <div className="min-h-screen">
      {/* Desktop: a fixed sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r bg-background lg:block print:hidden">
        <SidebarNav />
      </aside>

      {/* Mobile: the same sidebar, in a drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* lg:pl-64 must always match the sidebar's w-64: the sidebar is fixed, so this padding
          is what keeps the page content from sliding underneath it. */}
      <div className="flex min-h-screen flex-col lg:pl-64 print:pl-0">
        <Topbar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {/* key={pathname}: moving to another page clears a crashed state */}
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
        <footer className="border-t px-4 py-4 text-center text-sm text-muted-foreground sm:px-6 lg:px-8 print:hidden">
          &copy; {new Date().getFullYear()} Inventory
        </footer>
      </div>
    </div>
  );
}