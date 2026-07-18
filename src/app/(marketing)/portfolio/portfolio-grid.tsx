"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type Project = {
  title: string;
  category: "Residential" | "Commercial" | "Industrial" | "Remodeling";
  location: string;
  budget: string;
  timeline: string;
};

export const demoProjects: Project[] = [
  { title: "Skyline Corporate Office", category: "Commercial", location: "Denver, CO", budget: "$2.4M", timeline: "8 months" },
  { title: "Aspen Ridge Custom Home", category: "Residential", location: "Boulder, CO", budget: "$1.1M", timeline: "10 months" },
  { title: "Riverside Warehouse Retrofit", category: "Industrial", location: "Aurora, CO", budget: "$850K", timeline: "5 months" },
  { title: "Maple Street Kitchen Remodel", category: "Remodeling", location: "Denver, CO", budget: "$120K", timeline: "6 weeks" },
  { title: "Downtown Retail Build-Out", category: "Commercial", location: "Denver, CO", budget: "$680K", timeline: "4 months" },
  { title: "Hillcrest Family Home", category: "Residential", location: "Lakewood, CO", budget: "$950K", timeline: "9 months" },
  { title: "Union Yards Distribution Center", category: "Industrial", location: "Commerce City, CO", budget: "$3.1M", timeline: "12 months" },
  { title: "Cherry Creek Bathroom Renovation", category: "Remodeling", location: "Denver, CO", budget: "$65K", timeline: "4 weeks" },
];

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
            <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/15 text-sm text-muted-foreground">
              Before / after slider + gallery
            </div>
            <div className="space-y-3 p-5">
              <Badge variant="secondary" className="bg-secondary/15 text-secondary">
                {project.category}
              </Badge>
              <h3 className="font-semibold">{project.title}</h3>
              <p className="text-sm text-muted-foreground">{project.location}</p>
              <div className="flex justify-between border-t pt-3 text-xs text-muted-foreground">
                <span>Budget: {project.budget}</span>
                <span>Timeline: {project.timeline}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
