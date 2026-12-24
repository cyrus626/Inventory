import { useState } from "react";
import { Outlet } from "react-router-dom";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

import SidebarNav from "./SidebarNav";
import Topbar from "./Topbar";

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col lg:pl-64 print:pl-0">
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

      <div className="flex min-h-screen flex-col">
        <Topbar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
        <footer className="border-t px-4 py-4 text-center text-sm text-muted-foreground sm:px-6 lg:px-8 print:hidden">
          &copy; {new Date().getFullYear()} Inventory
        </footer>
      </div>
    </div>
  );
}