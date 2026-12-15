import { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { flags } from "@/lib/flags";

export const metadata: Metadata = {
  title: "Blog",
  alternates: { canonical: "/blog" },
  description: "News and updates from JLRR Construction.",
  // Not indexed until real articles are published.
  robots: { index: false },
};

async function getPosts() {
  if (!flags.publicCmsContent) return [];
  try {
    const posts = await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: "desc" },
    });
    return posts.map((post) => ({
      title: post.title,
      category: post.category ?? "General",
      date: (post.publishedAt ?? post.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      excerpt: post.excerpt ?? post.content.slice(0, 140),
    }));
  } catch {
    return [];
  }
}

export default async function BlogPage() {
  const posts = await getPosts();
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Blog</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          News and updates from JLRR Construction.
        </p>
      </div>

      {posts.length === 0 && (
        <p className="mt-12 text-center text-muted-foreground">No articles have been published yet.</p>
      )}

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <article key={post.title} className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="space-y-2 p-5">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="bg-secondary/15 text-secondary">
                  {post.category}
                </Badge>
                <span className="text-xs text-muted-foreground">{post.date}</span>
              </div>
              <h2 className="font-semibold">{post.title}</h2>
              <p className="text-sm text-muted-foreground">{post.excerpt}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
