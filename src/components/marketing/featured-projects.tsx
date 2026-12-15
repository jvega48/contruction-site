import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { flags } from "@/lib/flags";

async function getProjects() {
  if (!flags.publicCmsContent) return [];
  try {
    const projects = await prisma.portfolioProject.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    return projects.map((project) => ({
      title: project.title,
      image: project.heroImage,
      category: project.category.charAt(0).toUpperCase() + project.category.slice(1),
      location: "",
    }));
  } catch {
    return [];
  }
}

export async function FeaturedProjects() {
  const projects = await getProjects();
  // Only real projects entered in the admin CMS are shown.
  if (projects.length === 0) return null;

  return (
    <section className="bg-muted/30 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Featured Projects</h2>
          <p className="mt-4 text-muted-foreground">
            Recent work by JLRR Construction.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link
              key={project.title}
              href="/portfolio"
              className="group overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-lg"
            >
{project.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- CMS image URLs can be on any host
                <img src={project.image} alt={project.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="aspect-[4/3] bg-gradient-to-br from-primary/10 to-secondary/15" aria-hidden />
              )}
              <div className="space-y-2 p-5">
                <Badge variant="secondary" className="bg-secondary/15 text-secondary">
                  {project.category}
                </Badge>
                <h3 className="font-semibold group-hover:text-secondary">{project.title}</h3>
                <p className="text-sm text-muted-foreground">{project.location}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link href="/portfolio" className="font-medium text-secondary hover:underline">
            View full portfolio &rarr;
          </Link>
        </div>
      </div>
    </section>
  );
}
