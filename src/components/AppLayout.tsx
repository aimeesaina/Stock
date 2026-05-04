import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Package, ArrowDownToLine, ArrowUpFromLine,
  AlertTriangle, Bot, Menu, LogOut, FileText, X, RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useUserRole } from "@/hooks/useUserRole";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import NotificationBell from "@/components/NotificationBell";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/i18n/LanguageContext";

const navItems = [
  { to: "/", labelKey: "nav.dashboard", icon: LayoutDashboard, roles: ["manager", "worker"] },
  { to: "/stock", labelKey: "nav.stockItems", icon: Package, roles: ["manager", "worker"] },
  { to: "/received", labelKey: "nav.stockIn", icon: ArrowDownToLine, roles: ["manager", "worker"] },
  { to: "/issued", labelKey: "nav.stockOut", icon: ArrowUpFromLine, roles: ["manager", "worker"] },
  { to: "/alerts", labelKey: "nav.alerts", icon: AlertTriangle, roles: ["manager", "worker"] },
  { to: "/reorder", labelKey: "nav.reorder", icon: RefreshCw, roles: ["manager", "worker"] },
  { to: "/reports", labelKey: "nav.reports", icon: FileText, roles: ["manager", "worker"] },
  { to: "/ai-assistant", labelKey: "nav.aiAssistant", icon: Bot, roles: ["manager", "worker"] },
];

function NavContent({ onClose, role }: { onClose?: () => void; role: string }) {
  const location = useLocation();
  const { t } = useLanguage();
  const visibleItems = navItems.filter((item) => item.roles.includes(role));

  return (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg gradient-primary">
            <Package className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold text-sidebar-foreground tracking-tight">StockPro</span>
        </div>
        <Badge variant="outline" className="mt-2 text-xs capitalize border-sidebar-border text-sidebar-foreground/60">
          {role}
        </Badge>
      </div>
      <nav className="flex-1 p-3 space-y-0.5">
        {visibleItems.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                active
                  ? "bg-sidebar-accent text-sidebar-primary shadow-sm"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default function AppLayout({
  children,
  onSignOut,
}: {
  children: React.ReactNode;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { role } = useUserRole();
  const qc = useQueryClient();
  const { t } = useLanguage();

  useEffect(() => {
    const channel = supabase
      .channel("stock-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "stock_items" }, () => {
        qc.invalidateQueries({ queryKey: ["stock_items"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "stock_transactions" }, () => {
        qc.invalidateQueries({ queryKey: ["stock_transactions"] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);

  return (
    <div className="flex h-screen bg-background">
      <aside className="hidden md:flex w-60 flex-col bg-sidebar border-r border-sidebar-border">
        <NavContent role={role} />
        <div className="p-3 border-t border-sidebar-border">
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
            onClick={onSignOut}
          >
            <LogOut className="h-4 w-4 mr-2" />
            {t("nav.signOut")}
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between p-3 border-b bg-card/80 backdrop-blur-xl sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded-lg gradient-primary">
              <Package className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-sm">StockPro</span>
          </div>
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <NotificationBell />
            <Button variant="ghost" size="icon" onClick={onSignOut} className="h-8 w-8">
              <LogOut className="h-4 w-4" />
            </Button>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 bg-sidebar w-64">
                <NavContent onClose={() => setOpen(false)} role={role} />
              </SheetContent>
            </Sheet>
          </div>
        </header>

        <header className="hidden md:flex items-center justify-end gap-2 px-6 py-3 border-b bg-card/50 backdrop-blur-xl">
          <LanguageSwitcher />
          <NotificationBell />
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
