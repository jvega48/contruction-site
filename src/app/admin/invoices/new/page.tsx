import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LineItemsEditor } from "@/components/admin/line-items-editor";
import { ServerForm } from "@/components/admin/server-form";
import { createInvoice } from "../actions";

export const metadata: Metadata = { title: "New Invoice" };

export default async function NewInvoicePage() {
  await getAdminSession();

  const [clients, projects] = await Promise.all([
    prisma.client.findMany({ orderBy: { contactName: "asc" } }),
    prisma.project.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">New Invoice</h1>
        <p className="text-muted-foreground">Create a draft, progress, deposit, or final invoice.</p>
      </div>

      <ServerForm action={createInvoice} className="space-y-4 rounded-lg border bg-card p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="clientId">Client</Label>
            <Select name="clientId" required>
              <SelectTrigger id="clientId">
                <SelectValue placeholder="Select a client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.contactName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="projectId">Project (optional)</Label>
            <Select name="projectId">
              <SelectTrigger id="projectId">
                <SelectValue placeholder="No project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="type">Invoice type</Label>
          <Select name="type" defaultValue="DRAFT">
            <SelectTrigger id="type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="DEPOSIT">Deposit</SelectItem>
              <SelectItem value="PROGRESS">Progress Billing</SelectItem>
              <SelectItem value="PARTIAL">Partial</SelectItem>
              <SelectItem value="FINAL">Final</SelectItem>
              <SelectItem value="RECURRING">Recurring</SelectItem>
              <SelectItem value="CREDIT_NOTE">Credit Note</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Line items</Label>
          <LineItemsEditor />
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="subtotal">Subtotal ($)</Label>
            <Input id="subtotal" name="subtotal" type="number" step="0.01" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="taxAmount">Tax ($)</Label>
            <Input id="taxAmount" name="taxAmount" type="number" step="0.01" defaultValue={0} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="discount">Discount ($)</Label>
            <Input id="discount" name="discount" type="number" step="0.01" defaultValue={0} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="dueDate">Due date</Label>
          <Input id="dueDate" name="dueDate" type="date" />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="notes">Notes / payment terms</Label>
          <Textarea id="notes" name="notes" rows={3} />
        </div>

        <Button type="submit" className="w-full">
          Create Invoice
        </Button>
      </ServerForm>
    </div>
  );
}
