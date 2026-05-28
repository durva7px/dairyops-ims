import React from "react";
import { Link, useLocation } from "wouter";
import { useLogout } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { 
  Factory, 
  LayoutDashboard, 
  Package, 
  ClipboardList, 
  Wrench, 
  Activity, 
  Users, 
  LogOut,
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useQueryClient } from "@tanstack/react-query";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isManager } = useAuth();
  const [location] = useLocation();
  const logout = useLogout();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        localStorage.removeItem("auth_token");
        queryClient.clear();
        setLocation("/login");
      }
    });
  };

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/machines", label: "Machines", icon: Factory },
    { href: "/inventory", label: "Inventory", icon: Package },
    { href: "/purchase-requests", label: "Purchase Requests", icon: ClipboardList },
    { href: "/maintenance", label: "Maintenance", icon: Wrench },
    { href: "/production", label: "Production", icon: Activity },
    ...(isManager ? [{ href: "/users", label: "Users", icon: Users }] : []),
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
      <div className="p-4 flex items-center space-x-2 border-b border-sidebar-border h-16 shrink-0">
        <div className="bg-primary text-primary-foreground p-1.5 rounded">
          <Factory size={20} />
        </div>
        <span className="font-bold text-lg tracking-tight">DairyOps IMS</span>
      </div>
      
      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || location.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href}>
              <div className={`flex items-center space-x-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors ${isActive ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground"}`}>
                <Icon size={18} />
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-sm font-medium leading-none">{user?.fullName}</span>
            <span className="text-xs text-muted-foreground mt-1 capitalize">{user?.role}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} title="Log out">
            <LogOut size={18} />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <div className="hidden md:block w-64 shrink-0 h-full">
        <SidebarContent />
      </div>

      <div className="flex flex-col flex-1 overflow-hidden">
        <header className="md:hidden h-16 flex items-center justify-between px-4 border-b bg-card shrink-0">
          <div className="flex items-center space-x-2">
            <div className="bg-primary text-primary-foreground p-1.5 rounded">
              <Factory size={18} />
            </div>
            <span className="font-bold tracking-tight">DairyOps</span>
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu size={20} />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64">
              <SidebarContent />
            </SheetContent>
          </Sheet>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
