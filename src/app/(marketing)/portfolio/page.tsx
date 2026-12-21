import Link from "next/link";
import { Metadata } from "next";
import { Camera, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { ProjectCard } from "@/components/projects/project-card";
import { getPublishedCategories, getPublishedProjects, type PublicProject } from "@/lib/projects/service";
import { categoryText, UI } from "@/lib/projects/i18n";
import { LanguageToggle, T } from "@/components/projects/language";

export const metadata: Metadata = {
  title: "Portfolio",
  alternates: { canonical: "/portfolio" },
  description: "Completed projects by JLRR Construction, Anaheim, California.",
};

// Published projects change from the admin; render on request.
export const dynamic = "force-dynamic";

async function load(category?: string): Promise<{ projects: PublicProject[]; categories: string[] }> {
  try {
    const [projects, categories] = await Promise.all([getPublishedProjects(category), getPublishedCategories()]);
    return { projects, categories };
  } catch (e) {
    console.error("[portfolio] could not load projects", e);
    return { projects: [], categories: [] };
  }
}

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category: rawCategory } = await searchParams;
  const category = rawCategory?.slice(0, 60) || undefined;
  const { projects, categories } = await load(category);
  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
    );
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          <T text={UI.portfolioTitle} />
        </h1>
        <p className="mt-6 text-lg text-muted-foreground">
          <T text={UI.portfolioIntro(company.name)} />
        </p>
        <LanguageToggle className="mt-6" />
      </div>

      <div className="mt-12">
        {categories.length > 1 && (
          <nav aria-label="Project categories" className="mb-10 flex flex-wrap justify-center gap-2">
            <Link href="/portfolio" className={chip(!category)} aria-current={!category ? "page" : undefined}>
              <T text={UI.all} />
            </Link>
            {categories.map((c) => {
              const active = category?.toLowerCase() === c.toLowerCase();
              return (
                <Link key={c} href={`/portfolio?category=${encodeURIComponent(c)}`} className={chip(active)} aria-current={active ? "page" : undefined}>
                  <T text={categoryText(c)} />
                </Link>
              );
            })}
          </nav>
        )}
        {projects.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        ) : category ? (
          <p className="text-center text-muted-foreground">
            <T text={UI.noneInCategory} />{" "}
            <Link href="/portfolio" className="underline">
              <T text={UI.seeAll} />
            </Link>
            .
          </p>
        ) : (
          <div className="mx-auto max-w-2xl rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary/15 text-secondary">
              <Camera className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="mt-5 text-xl font-semibold">
              <T text={UI.emptyTitle} />
            </h2>
            <p className="mt-3 text-muted-foreground">
              <T text={UI.emptyBody} />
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
