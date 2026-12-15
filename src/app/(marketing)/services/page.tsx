import { Metadata } from "next";
import Link from "next/link";
import {
  Blocks,
  Building2,
  Construction,
  Droplets,
  Hammer,
  HardHat,
  Home,
  Layers,
  Lightbulb,
  PaintBucket,
  PaintRoller,
  PanelsTopLeft,
  Ruler,
  Shovel,
  Snowflake,
  SquareStack,
  Trash2,
  Wrench,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { services } from "@/lib/nav";

export const metadata: Metadata = {
  title: "Services",
  alternates: { canonical: "/services" },
  description:
    "Full-service construction: residential, commercial, remodeling, roofing, concrete, framing, and more.",
};

const icons: Record<(typeof services)[number], React.ComponentType<{ className?: string }>> = {
  "Residential Construction": Home,
  "Commercial Construction": Building2,
  Remodeling: Hammer,
  Renovations: Construction,
  Roofing: PanelsTopLeft,
  Concrete: SquareStack,
  Framing: Ruler,
  Drywall: Layers,
  Painting: PaintRoller,
  Plumbing: Droplets,
  Electrical: Zap,
  HVAC: Snowflake,
  Excavation: Shovel,
  Demolition: Trash2,
  Flooring: Blocks,
  Masonry: HardHat,
  "Interior Finish": Lightbulb,
  "Exterior Finish": PaintBucket,
  "Project Management": Wrench,
};

const descriptions: Record<(typeof services)[number], string> = {
  "Residential Construction": "Custom homes and additions built from the ground up with in-house trade crews.",
  "Commercial Construction": "Office, retail, and industrial builds delivered on schedule and on budget.",
  Remodeling: "Kitchen, bathroom, and whole-home remodels tailored to your lifestyle.",
  Renovations: "Structural and cosmetic renovations that modernize existing spaces.",
  Roofing: "Roof replacement, repair, and inspection for residential and commercial properties.",
  Concrete: "Foundations, driveways, and flatwork poured and finished to spec.",
  Framing: "Precision wood and steel framing for new construction and additions.",
  Drywall: "Hanging, taping, and finishing for smooth, paint-ready walls.",
  Painting: "Interior and exterior painting with premium, long-lasting finishes.",
  Plumbing: "Plumbing installation and repair for new builds and retrofits.",
  Electrical: "Code-compliant wiring, panel upgrades, and lighting design.",
  HVAC: "Heating, ventilation, and air conditioning installation and service.",
  Excavation: "Site prep, grading, and excavation for foundations and utilities.",
  Demolition: "Safe, permitted demolition for structures large and small.",
  Flooring: "Hardwood, tile, and luxury vinyl flooring installation.",
  Masonry: "Brick, block, and stone masonry for structural and decorative work.",
  "Interior Finish": "Trim carpentry, cabinetry, and finish details that complete a space.",
  "Exterior Finish": "Siding, stucco, and exterior trim for lasting curb appeal.",
  "Project Management": "Dedicated project managers coordinating schedule, budget, and trades.",
};

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Our Services</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Full-service construction under one roof — every trade your project
          needs, delivered by our own in-house teams.
        </p>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => {
          const Icon = icons[service];
          const anchorId = service.toLowerCase().replace(/\s+/g, "-");
          return (
            <div
              key={service}
              id={anchorId}
              className="scroll-mt-24 rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-lg"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold">{service}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{descriptions[service]}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-20 rounded-2xl bg-primary px-8 py-14 text-center text-primary-foreground">
        <h2 className="text-3xl font-bold">Ready to start your project?</h2>
        <p className="mx-auto mt-3 max-w-xl text-primary-foreground/80">
          Tell us about your project and request an estimate.
        </p>
        <Button
          size="lg"
          className="mt-6 bg-secondary text-secondary-foreground hover:bg-secondary/90"
          nativeButton={false}
          render={<Link href="/contact" />}
        >
          Request a Quote
        </Button>
      </div>
    </div>
  );
}
