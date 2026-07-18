import { Clock, Calendar, ClipboardList, ShieldCheck, CalendarOff, Bell } from "lucide-react";

export const employeeNav = [
  { label: "Dashboard", href: "/employee", icon: Clock },
  { label: "Schedule", href: "/employee/schedule", icon: Calendar },
  { label: "Daily Reports", href: "/employee/reports", icon: ClipboardList },
  { label: "Safety Checklists", href: "/employee/safety", icon: ShieldCheck },
  { label: "Time Off", href: "/employee/time-off", icon: CalendarOff },
  { label: "Announcements", href: "/employee/announcements", icon: Bell },
] as const;
