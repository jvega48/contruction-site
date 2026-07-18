import {
  FileText,
  LayoutDashboard,
  Calendar,
  MessageSquare,
  Receipt,
  ClipboardList,
  Wrench,
  FolderKanban,
  UserCog,
} from "lucide-react";

export const portalNav = [
  { label: "Overview", href: "/portal", icon: LayoutDashboard },
  { label: "Projects", href: "/portal/projects", icon: FolderKanban },
  { label: "Documents", href: "/portal/documents", icon: FileText },
  { label: "Invoices", href: "/portal/invoices", icon: Receipt },
  { label: "Estimates", href: "/portal/estimates", icon: ClipboardList },
  { label: "Schedule", href: "/portal/schedule", icon: Calendar },
  { label: "Messages", href: "/portal/messages", icon: MessageSquare },
  { label: "Service Requests", href: "/portal/service-requests", icon: Wrench },
  { label: "Account", href: "/portal/account", icon: UserCog },
] as const;
