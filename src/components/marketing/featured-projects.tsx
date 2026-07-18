import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";

const demoProjects = [
  { title: "Skyline Corporate Office", category: "Commercial", location: "Denver, CO" },
  { title: "Aspen Ridge Custom Home", category: "Residential", location: "Boulder, CO" },
  { title: "Riverside Warehouse Retrofit", category: "Industrial", location: "Aurora, CO" },
];

async function getProjects() {
  try {
    const projects = await prisma.portfolioProject.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    if (projects.length === 0) return demoProjects;
    return projects.map((project) => ({
      title: project.title,
      category: project.category.charAt(0).toUpperCase() + project.category.slice(1),
      location: "",
    }));
  } catch {
    return demoProjects;
  }
}

export async function FeaturedProjects() {
  const projects = await getProjects();

  return (
    <section className="bg-muted/30 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Featured Projects</h2>
          <p className="mt-4 text-muted-foreground">
            A look at recent work across residential, commercial, and industrial builds.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link
              key={project.title}
              href="/portfolio"
              className="group overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-lg"
            >
              <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/15 text-sm text-muted-foreground">
                Project photo
              </div>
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
