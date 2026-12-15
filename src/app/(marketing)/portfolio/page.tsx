import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { flags } from "@/lib/flags";
import { Camera, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/nav";
import { PortfolioGrid, type Project } from "./portfolio-grid";

export const metadata: Metadata = {
  title: "Portfolio",
  alternates: { canonical: "/portfolio" },
  description: "Project gallery from JLRR Construction, Anaheim, California.",
};

const categoryLabel: Record<string, Project["category"]> = {
  residential: "Residential",
  commercial: "Commercial",
  industrial: "Industrial",
  remodeling: "Remodeling",
};

async function getProjects(): Promise<Project[]> {
  if (!flags.publicCmsContent) return [];
  try {
    const projects = await prisma.portfolioProject.findMany({ orderBy: { createdAt: "desc" } });
    return projects.map((project) => ({
      title: project.title,
      image: project.heroImage,
      category: categoryLabel[project.category] ?? "Residential",
      location: "",
      budget: project.budget ? `$${Number(project.budget).toLocaleString()}` : "",
      timeline: project.timeline ?? "",
    }));
  } catch {
    return [];
  }
}

export default async function PortfolioPage() {
  const projects = await getProjects();
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Our Portfolio</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Photos and details of {company.name} projects.
        </p>
      </div>

      <div className="mt-12">
        {projects.length > 0 ? (
          <PortfolioGrid projects={projects} />
        ) : (
          <div className="mx-auto max-w-2xl rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary/15 text-secondary">
              <Camera className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="mt-5 text-xl font-semibold">Our project gallery has not been published yet</h2>
            <p className="mt-3 text-muted-foreground">
              To ask about our work or discuss your own project, get in touch with us directly.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
                nativeButton={false}
                render={<a href={`mailto:${company.email}`} />}
              >
                <Mail className="mr-2 h-4 w-4" aria-hidden />
                {company.email}
              </Button>
              <Button variant="outline" nativeButton={false} render={<a href={company.phoneHref} />}>
                <Phone className="mr-2 h-4 w-4" aria-hidden />
                {company.phone}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
