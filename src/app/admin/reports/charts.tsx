"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useT } from "@/lib/admin-i18n/client";

const primary = "var(--color-primary)";
const secondary = "var(--color-secondary)";

export function RevenueChart({ data }: { data: { month: string; revenue: number }[] }) {
  const { t } = useT();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis dataKey="month" fontSize={12} />
        <YAxis fontSize={12} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
        <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
        <Line type="monotone" dataKey="revenue" name={t("revenue")} stroke={secondary} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function EmployeeHoursChart({ data }: { data: { name: string; hours: number }[] }) {
  const { t } = useT();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis dataKey="name" fontSize={12} />
        <YAxis fontSize={12} />
        <Tooltip formatter={(value) => t("{n} hrs", { n: Number(value).toFixed(1) })} />
        <Bar dataKey="hours" name={t("hours")} fill={primary} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MaterialCostChart({ data }: { data: { name: string; value: number }[] }) {
  const { t } = useT();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis type="number" fontSize={12} tickFormatter={(v) => `$${v.toLocaleString()}`} />
        <YAxis type="category" dataKey="name" width={140} fontSize={12} />
        <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
        <Bar dataKey="value" name={t("value")} fill={secondary} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
