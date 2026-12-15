"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type Project = {
  title: string;
  image: string;
  category: "Residential" | "Commercial" | "Industrial" | "Remodeling";
  location: string;
  budget: string;
  timeline: string;
};

const categories = ["All", "Residential", "Commercial", "Industrial", "Remodeling"] as const;

export function PortfolioGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<(typeof categories)[number]>("All");

  const filtered = filter === "All" ? projects : projects.filter((p) => p.category === filter);

  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={filter === category}
            onClick={() => setFilter(category)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              filter === category
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((project) => (
          <div key={project.title} className="overflow-hidden rounded-xl border bg-card shadow-sm">
            {project.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- CMS image URLs can be on any host
              <img src={project.image} alt={project.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
            ) : (
              <div className="aspect-[4/3] bg-gradient-to-br from-primary/10 to-secondary/15" aria-hidden />
            )}
            <div className="space-y-3 p-5">
              <Badge variant="secondary" className="bg-secondary/15 text-secondary">
                {project.category}
              </Badge>
              <h3 className="font-semibold">{project.title}</h3>
              <p className="text-sm text-muted-foreground">{project.location}</p>
              {(project.budget || project.timeline) && (
                <div className="flex justify-between border-t pt-3 text-xs text-muted-foreground">
                  {project.budget && <span>Budget: {project.budget}</span>}
                  {project.timeline && <span>Timeline: {project.timeline}</span>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
