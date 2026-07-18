import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ServerForm } from "@/components/admin/server-form";
import { createBlogPost } from "../../actions";

export const metadata: Metadata = { title: "New Blog Post" };

export default async function NewBlogPostPage() {
  await getAdminSession();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">New Blog Post</h1>
      </div>

      <ServerForm action={createBlogPost} className="space-y-4 rounded-lg border bg-card p-6">
        <div className="space-y-1.5">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" required />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="category">Category</Label>
            <Input id="category" name="category" placeholder="Remodeling, Commercial..." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="coverImage">Cover image URL</Label>
            <Input id="coverImage" name="coverImage" type="url" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="excerpt">Excerpt</Label>
          <Textarea id="excerpt" name="excerpt" rows={2} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="content">Content</Label>
          <Textarea id="content" name="content" rows={10} required />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="published" className="h-4 w-4" />
          Publish immediately
        </label>
        <Button type="submit" className="w-full">
          Save Post
        </Button>
      </ServerForm>
    </div>
  );
}
