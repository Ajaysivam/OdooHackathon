"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { usePLM } from "@/lib/plm-context";
import {
  LayoutDashboard,
  Package,
  Layers,
  FileText,
  BarChart3,
  Settings,
  Boxes,
  Users,
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();
  const { user } = usePLM();

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/products", label: "Products", icon: Package },
    { href: "/bom", label: "Bills of Materials", icon: Layers },
    ...(user?.role !== "Operations User" ? [
      { href: "/eco", label: "Engineering Change Orders", icon: FileText }
    ] : []),
    ...(user?.role === "Admin" || user?.role === "Approver" ? [
      { href: "/reports", label: "Reports", icon: BarChart3 }
    ] : []),
    ...(user?.role === "Admin" ? [
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/roles", label: "Users & Roles", icon: Users }
    ] : []),
  ];

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-sidebar-border bg-sidebar">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
            <Boxes className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-sidebar-foreground">Neural Forge</span>
            <span className="text-xs text-muted-foreground">Engineering Control</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-sidebar-border p-4">
          <p className="text-xs text-muted-foreground">
            Neural Forge v2.4.0
          </p>
        </div>
      </div>
    </aside>
  );
}
