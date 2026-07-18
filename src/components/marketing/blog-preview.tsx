import Link from "next/link";
import { prisma } from "@/lib/prisma";

const demoPosts = [
  { title: "5 Signs It's Time to Remodel Your Kitchen", category: "Remodeling", date: "Jun 12, 2026" },
  { title: "How to Budget for a Commercial Build-Out", category: "Commercial", date: "May 28, 2026" },
  { title: "Choosing Materials That Survive Colorado Winters", category: "Residential", date: "May 10, 2026" },
];

async function getPosts() {
  try {
    const posts = await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: "desc" },
      take: 3,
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
    }));
  } catch {
    return demoPosts;
  }
}

export async function BlogPreview() {
  const posts = await getPosts();

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">From the Blog</h2>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <Link
            key={post.title}
            href="/blog"
            className="group overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-lg"
          >
            <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/15 text-sm text-muted-foreground">
              Featured image
            </div>
            <div className="space-y-2 p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-secondary">
                {post.category} · {post.date}
              </p>
              <h3 className="font-semibold group-hover:text-secondary">{post.title}</h3>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link href="/blog" className="font-medium text-secondary hover:underline">
          Read more articles &rarr;
        </Link>
      </div>
    </section>
  );
}
