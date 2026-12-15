import {
  LayoutDashboard,
  Users,
  FolderKanban,
  ClipboardList,
  Receipt,
  UserCog,
  Truck,
  Package,
  Calendar,
  BarChart3,
  Newspaper,
  LifeBuoy,
  Settings,
  Search,
  ShieldCheck,
  Contact,
  History,
  Images,
  Boxes,
  Building2,
  SlidersHorizontal,
} from "lucide-react";

type NavItem = { label: string; href: string; icon: typeof LayoutDashboard; section: string };

export const adminNav: readonly NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, section: "" },
  { label: "Invoices", href: "/admin/invoices", icon: Receipt, section: "Billing" },
  { label: "Invoice History", href: "/admin/invoices/history", icon: History, section: "Billing" },
  { label: "Customers", href: "/admin/customers", icon: Contact, section: "Billing" },
  { label: "Materials / Catalog", href: "/admin/invoices/catalog", icon: Boxes, section: "Billing" },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban, section: "Projects" },
  { label: "Project Gallery", href: "/admin/projects/gallery", icon: Images, section: "Projects" },
  { label: "Branches", href: "/admin/invoices/settings#branches", icon: Building2, section: "Company" },
  { label: "Invoice Settings", href: "/admin/invoices/settings", icon: SlidersHorizontal, section: "Company" },
  { label: "Settings", href: "/admin/settings", icon: Settings, section: "Company" },
  { label: "Account", href: "/admin/account", icon: ShieldCheck, section: "Company" },
  { label: "CRM", href: "/admin/crm", icon: Users, section: "More" },
  { label: "Estimates", href: "/admin/estimates", icon: ClipboardList, section: "More" },
  { label: "Employees", href: "/admin/employees", icon: UserCog, section: "More" },
  { label: "Equipment", href: "/admin/equipment", icon: Truck, section: "More" },
  { label: "Inventory", href: "/admin/inventory", icon: Package, section: "More" },
  { label: "Scheduling", href: "/admin/scheduling", icon: Calendar, section: "More" },
  { label: "Reports", href: "/admin/reports", icon: BarChart3, section: "More" },
  { label: "Website CMS", href: "/admin/cms", icon: Newspaper, section: "More" },
  { label: "Service Requests", href: "/admin/service-requests", icon: LifeBuoy, section: "More" },
  { label: "Search", href: "/admin/search", icon: Search, section: "More" },
];

/**
 * The one nav item to highlight: the longest href that matches the current
 * path, so /admin/invoices/history lights up "Invoice History", not "Invoices".
 * Anchored links (#branches) never take the highlight from their page.
 */
export function activeNavHref(pathname: string): string | null {
  let best: string | null = null;
  for (const item of adminNav) {
    if (item.href.includes("#")) continue;
    const hit = item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (hit && (!best || item.href.length > best.length)) best = item.href;
  }
  return best;
}
