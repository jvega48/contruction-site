import Link from "next/link";
import { Metadata } from "next";
import { Plus, Star } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getT } from "@/lib/admin-i18n/server";
import { PORTFOLIO_CATEGORY } from "./portfolio/categories";
import { PublishToggle } from "./publish-toggle";
import { DeleteButton } from "./delete-button";
import { deleteBlogPost, deleteTestimonial, deletePortfolioProject } from "./actions";
import { NewTestimonialDialog } from "./new-testimonial-dialog";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Website CMS") };
}

export default async function AdminCmsPage() {
  await getAdminSession();
  const { t } = await getT();

  const [posts, testimonials, portfolioProjects] = await Promise.all([
    prisma.blogPost.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.testimonial.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.portfolioProject.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold">{t("Website CMS")}</h1>
        <p className="text-muted-foreground">{t("Manage blog posts, testimonials, and portfolio projects shown on the public site.")}</p>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("Blog Posts")}</h2>
          <Button size="sm" nativeButton={false} render={<Link href="/admin/cms/blog/new" />}>
            <Plus className="mr-1.5 h-4 w-4" />
            {t("New Post")}
          </Button>
        </div>
        <div className="space-y-2">
          {posts.length === 0 && <p className="text-sm text-muted-foreground">{t("No posts yet.")}</p>}
          {posts.map((post) => (
            <div key={post.id} className="flex items-center justify-between rounded-lg border bg-card p-3">
              <div>
                <Link href={`/admin/cms/blog/${post.id}`} className="font-medium hover:text-secondary">
                  {post.title}
                </Link>
                <p className="text-xs text-muted-foreground">{post.category ?? t("Uncategorized")}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={post.published ? "secondary" : "outline"}>
                  {post.published ? t("Published") : t("Draft")}
                </Badge>
                <PublishToggle postId={post.id} published={post.published} />
                <DeleteButton onDelete={deleteBlogPost.bind(null, post.id)} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("Testimonials")}</h2>
          <NewTestimonialDialog />
        </div>
        <div className="space-y-2">
          {testimonials.length === 0 && <p className="text-sm text-muted-foreground">{t("No testimonials yet.")}</p>}
          {testimonials.map((testimonial) => (
            <div key={testimonial.id} className="flex items-center justify-between rounded-lg border bg-card p-3">
              <div>
                <p className="font-medium">
                  {testimonial.name} {testimonial.company ? `· ${testimonial.company}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">“{testimonial.quote}”</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-0.5 text-xs text-secondary">
                  {testimonial.rating}
                  <Star className="h-3 w-3 fill-current" />
                </span>
                {testimonial.featured && <Badge variant="secondary">{t("Featured")}</Badge>}
                <DeleteButton onDelete={deleteTestimonial.bind(null, testimonial.id)} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("Portfolio Projects")}</h2>
          <Button size="sm" nativeButton={false} render={<Link href="/admin/cms/portfolio/new" />}>
            <Plus className="mr-1.5 h-4 w-4" />
            {t("New Project")}
          </Button>
        </div>
        <div className="space-y-2">
          {portfolioProjects.length === 0 && <p className="text-sm text-muted-foreground">{t("No portfolio projects yet.")}</p>}
          {portfolioProjects.map((project) => (
            <div key={project.id} className="flex items-center justify-between rounded-lg border bg-card p-3">
              <div>
                <Link href={`/admin/cms/portfolio/${project.id}`} className="font-medium hover:text-secondary">
                  {project.title}
                </Link>
                <p className="text-xs text-muted-foreground capitalize">{PORTFOLIO_CATEGORY[project.category] ? t(PORTFOLIO_CATEGORY[project.category]) : project.category}</p>
              </div>
              <DeleteButton onDelete={deletePortfolioProject.bind(null, project.id)} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
