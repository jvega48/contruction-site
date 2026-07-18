import { Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

const demoTestimonials = [
  {
    quote:
      "Ubices Construction rebuilt our office space on time and under budget. Communication was excellent from day one.",
    name: "Sarah Mitchell",
    company: "Mitchell & Co. Law",
    rating: 5,
  },
  {
    quote:
      "Our custom home came out better than we imagined. The crew was professional and kept us updated every step.",
    name: "David Chen",
    company: "Homeowner, Aspen Ridge",
    rating: 5,
  },
  {
    quote:
      "Best general contractor we've worked with on warehouse retrofits. Safety-first culture and great craftsmanship.",
    name: "Maria Lopez",
    company: "Riverside Logistics",
    rating: 5,
  },
];

async function getTestimonials() {
  try {
    const testimonials = await prisma.testimonial.findMany({
      where: { featured: true },
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    if (testimonials.length === 0) return demoTestimonials;
    return testimonials.map((t) => ({
      quote: t.quote,
      name: t.name,
      company: t.company ?? "",
      rating: t.rating,
    }));
  } catch {
    return demoTestimonials;
  }
}

export async function Testimonials() {
  const testimonials = await getTestimonials();

  return (
    <section className="bg-primary py-20 text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">What Our Clients Say</h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <Card key={t.name} className="border-primary-foreground/10 bg-primary-foreground/5">
              <CardContent className="pt-6">
                <div className="mb-3 flex gap-0.5 text-secondary">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-primary-foreground/85">&ldquo;{t.quote}&rdquo;</p>
                <p className="mt-4 text-sm font-semibold">{t.name}</p>
                <p className="text-xs text-primary-foreground/60">{t.company}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
