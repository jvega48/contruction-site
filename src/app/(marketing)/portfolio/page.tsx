import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { flags } from "@/lib/flags";
import Link from "next/link";
import { PortfolioGrid, type Project } from "./portfolio-grid";

export const metadata: Metadata = {
  title: "Portfolio",
  alternates: { canonical: "/portfolio" },
  description: "Browse completed residential, commercial, industrial, and remodeling projects.",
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
          A selection of our residential, commercial, and remodeling work.
        </p>
      </div>

      <div className="mt-12">
        {projects.length > 0 ? (
          <PortfolioGrid projects={projects} />
        ) : (
          <p className="text-center text-muted-foreground">
            Project photos are on their way. To see examples of our work,{" "}
            <Link href="/contact" className="font-medium text-secondary hover:underline">
              contact us
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
