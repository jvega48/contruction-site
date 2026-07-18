import { notFound } from "next/navigation";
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
import { updatePortfolioProject } from "../../actions";

export const metadata: Metadata = { title: "Edit Portfolio Project" };

export default async function EditPortfolioProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getAdminSession();

  const project = await prisma.portfolioProject.findUnique({ where: { id } });
  if (!project) {
    notFound();
  }

  const updateAction = updatePortfolioProject.bind(null, project.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Edit Portfolio Project</h1>
      </div>

      <ServerForm action={updateAction} className="space-y-4 rounded-lg border bg-card p-6">
        <div className="space-y-1.5">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" defaultValue={project.title} required />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="category">Category</Label>
            <Select name="category" defaultValue={project.category}>
              <SelectTrigger id="category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="residential">Residential</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="industrial">Industrial</SelectItem>
                <SelectItem value="remodeling">Remodeling</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="heroImage">Hero image URL</Label>
            <Input id="heroImage" name="heroImage" type="url" defaultValue={project.heroImage} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="budget">Budget ($)</Label>
            <Input
              id="budget"
              name="budget"
              type="number"
              step="0.01"
              defaultValue={project.budget ? Number(project.budget) : undefined}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="timeline">Timeline</Label>
            <Input id="timeline" name="timeline" defaultValue={project.timeline ?? ""} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" rows={4} defaultValue={project.description} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="clientQuote">Client quote (optional)</Label>
          <Textarea id="clientQuote" name="clientQuote" rows={2} defaultValue={project.clientQuote ?? ""} />
        </div>
        <Button type="submit" className="w-full">
          Save Changes
        </Button>
      </ServerForm>
    </div>
  );
}
