import Link from "next/link";
import { Building2, Hammer, Home, PaintBucket, Wrench, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const featured = [
  { icon: Home, title: "Residential Construction", description: "Custom homes built to last, from foundation to finish." },
  { icon: Building2, title: "Commercial Construction", description: "Office, retail, and industrial builds delivered on schedule." },
  { icon: Hammer, title: "Remodeling & Renovations", description: "Kitchens, bathrooms, and whole-home transformations." },
  { icon: Wrench, title: "Plumbing & HVAC", description: "Licensed mechanical trades for new builds and retrofits." },
  { icon: Zap, title: "Electrical", description: "Code-compliant wiring, panels, and lighting design." },
  { icon: PaintBucket, title: "Interior & Exterior Finish", description: "Painting, flooring, and finish carpentry done right." },
];

export function ServicesPreview() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Full-Service Construction, Under One Roof
        </h2>
        <p className="mt-4 text-muted-foreground">
          From the first shovel of dirt to the final walkthrough, our in-house
          teams cover every trade your project needs.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((service) => (
          <Card key={service.title} className="transition-shadow hover:shadow-lg">
            <CardHeader>
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                <service.icon className="h-5 w-5" />
              </div>
              <CardTitle className="text-lg">{service.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{service.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link href="/services" className="font-medium text-secondary hover:underline">
          View all 19 services &rarr;
        </Link>
      </div>
    </section>
  );
}
