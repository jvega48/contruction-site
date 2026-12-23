import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ServerForm } from "@/components/admin/server-form";
import { getT } from "@/lib/admin-i18n/server";
import { updateBlogPost } from "../../actions";
import { PublishToggle } from "../../publish-toggle";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Edit Blog Post") };
}

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await getAdminSession();
  const { t } = await getT();

  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) {
    notFound();
  }

  const updateAction = updateBlogPost.bind(null, post.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("Edit Blog Post")}</h1>
        <PublishToggle postId={post.id} published={post.published} />
      </div>

      <ServerForm action={updateAction} className="space-y-4 rounded-lg border bg-card p-6">
        <div className="space-y-1.5">
          <Label htmlFor="title">{t("Title")}</Label>
          <Input id="title" name="title" defaultValue={post.title} required />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="category">{t("Category")}</Label>
            <Input id="category" name="category" defaultValue={post.category ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="coverImage">{t("Cover image URL")}</Label>
            <Input id="coverImage" name="coverImage" type="url" defaultValue={post.coverImage ?? ""} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="excerpt">{t("Excerpt")}</Label>
          <Textarea id="excerpt" name="excerpt" rows={2} defaultValue={post.excerpt ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="content">{t("Content")}</Label>
          <Textarea id="content" name="content" rows={10} defaultValue={post.content} required />
        </div>
        <Button type="submit" className="w-full">
          {t("Save Changes")}
        </Button>
      </ServerForm>
    </div>
  );
}
