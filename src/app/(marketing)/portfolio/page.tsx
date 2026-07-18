import { Metadata } from "next";
import { PortfolioGrid } from "./portfolio-grid";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "Browse completed residential, commercial, industrial, and remodeling projects.",
};

export default function PortfolioPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Our Portfolio</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          A selection of recent residential, commercial, industrial, and
          remodeling projects across the Denver metro area.
        </p>
      </div>

      <div className="mt-12">
        <PortfolioGrid />
      </div>
    </div>
  );
}
