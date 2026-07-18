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
import { ServerForm } from "@/components/admin/server-form";
import { createProject } from "../actions";

export const metadata: Metadata = { title: "New Project" };

export default async function NewProjectPage() {
  await getAdminSession();

  const [clients, managers] = await Promise.all([
    prisma.client.findMany({ orderBy: { contactName: "asc" } }),
    prisma.user.findMany({ where: { role: "PROJECT_MANAGER" }, orderBy: { fullName: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">New Project</h1>
        <p className="text-muted-foreground">Create a new project and assign a project manager.</p>
      </div>

      <ServerForm action={createProject} className="space-y-4 rounded-lg border bg-card p-6">
        <div className="space-y-1.5">
          <Label htmlFor="name">Project name</Label>
          <Input id="name" name="name" required />
        </div>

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
                    {client.companyName ? ` (${client.companyName})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="managerId">Project manager</Label>
            <Select name="managerId">
              <SelectTrigger id="managerId">
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                {managers.map((manager) => (
                  <SelectItem key={manager.id} value={manager.id}>
                    {manager.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="budget">Budget ($)</Label>
            <Input id="budget" name="budget" type="number" step="0.01" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="address">Site address</Label>
            <Input id="address" name="address" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="startDate">Start date</Label>
            <Input id="startDate" name="startDate" type="date" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="endDate">Target end date</Label>
            <Input id="endDate" name="endDate" type="date" />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" rows={3} />
        </div>

        <Button type="submit" className="w-full">
          Create Project
        </Button>
      </ServerForm>
    </div>
  );
}
