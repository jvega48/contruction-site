import { Metadata } from "next";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Blog",
  description: "Construction tips, project spotlights, and industry insights from Ubices Construction.",
};

const demoPosts = [
  { title: "5 Signs It's Time to Remodel Your Kitchen", category: "Remodeling", date: "Jun 12, 2026", excerpt: "From outdated layouts to failing appliances, here's how to know when a remodel makes sense." },
  { title: "How to Budget for a Commercial Build-Out", category: "Commercial", date: "May 28, 2026", excerpt: "A practical breakdown of costs to expect when planning a retail or office build-out." },
  { title: "Choosing Materials That Survive Colorado Winters", category: "Residential", date: "May 10, 2026", excerpt: "Material choices that hold up against freeze-thaw cycles and heavy snow loads." },
  { title: "Understanding Change Orders on Your Project", category: "Project Management", date: "Apr 22, 2026", excerpt: "What a change order is, why it happens, and how we keep clients informed." },
  { title: "Safety First: Our Job Site Standards", category: "Safety", date: "Apr 2, 2026", excerpt: "A look at the safety protocols we follow on every job site, every day." },
  { title: "Concrete Curing Times: What to Expect", category: "Concrete", date: "Mar 15, 2026", excerpt: "How long concrete really needs to cure before it's ready for load." },
];

async function getPosts() {
  try {
    const posts = await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: "desc" },
    });
    if (posts.length === 0) return demoPosts;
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
    return demoPosts;
  }
}

export default async function BlogPage() {
  const posts = await getPosts();
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Blog</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Tips, project spotlights, and industry insights from our team.
        </p>
      </div>

      <div className="mx-auto mt-8 max-w-md">
        <Input placeholder="Search articles..." aria-label="Search articles" />
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <article key={post.title} className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/15 text-sm text-muted-foreground">
              Featured image
            </div>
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
