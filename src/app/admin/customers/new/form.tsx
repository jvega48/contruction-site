"use client";

import { useRouter } from "next/navigation";
import { CustomerForm } from "@/components/invoicing/customer-form";

export function NewCustomer() {
  const router = useRouter();
  return <CustomerForm onSaved={(c) => router.push(`/admin/customers/${c.id}`)} onCancel={() => router.push("/admin/customers")} />;
}
