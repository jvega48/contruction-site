import { Metadata } from "next";
import { Award, HeartHandshake, ShieldCheck, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Ubices Construction's history, mission, values, leadership, and safety standards.",
};

const values = [
  { icon: Target, title: "Integrity", description: "We do what we say, and we say what we do." },
  { icon: ShieldCheck, title: "Safety", description: "Every job site follows OSHA-compliant protocols, no exceptions." },
  { icon: Award, title: "Craftsmanship", description: "Quality work that stands up to inspection and time." },
  { icon: HeartHandshake, title: "Partnership", description: "We treat every client relationship as a long-term partnership." },
];

const leadership = [
  { name: "Marcus Ubices", title: "Founder & CEO", bio: "18+ years leading commercial and residential builds across Colorado." },
  { name: "Elena Torres", title: "VP of Operations", bio: "Oversees project delivery, scheduling, and field operations." },
  { name: "James Okafor", title: "Chief Estimator", bio: "20 years of cost estimation across residential and industrial projects." },
];

const timeline = [
  { year: "2008", event: "Ubices Construction founded as a residential remodeling company." },
  { year: "2013", event: "Expanded into commercial construction and secured first office build-out contract." },
  { year: "2018", event: "Reached 100 completed projects; opened second crew for industrial retrofits." },
  { year: "2023", event: "Achieved zero lost-time safety incidents for three consecutive years." },
  { year: "2026", event: "450+ projects completed across residential, commercial, and industrial sectors." },
];

const certifications = [
  "Colorado General Contractor License #GC-88213",
  "OSHA 30-Hour Certified Safety Program",
  "LEED Accredited Professionals on Staff",
  "Better Business Bureau A+ Rating",
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">About Ubices Construction</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Since 2008, we&apos;ve grown from a small residential remodeling crew
          into a full-service general contractor trusted by homeowners and
          businesses across Colorado.
        </p>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-8">
          <h2 className="text-xl font-semibold">Our Mission</h2>
          <p className="mt-3 text-muted-foreground">
            To deliver every construction project on time, on budget, and to
            the highest standard of craftsmanship — while treating clients,
            employees, and subcontractors with respect and transparency.
          </p>
        </div>
        <div className="rounded-xl border bg-card p-8">
          <h2 className="text-xl font-semibold">Our Vision</h2>
          <p className="mt-3 text-muted-foreground">
            To be the most trusted general contractor in the Rocky Mountain
            region, known for safety, quality, and long-term client
            relationships.
          </p>
        </div>
      </div>

      <div className="mt-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">Core Values</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((value) => (
            <Card key={value.title} className="text-center">
              <CardContent className="pt-6">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                  <value.icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold">{value.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{value.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="mt-20">
        <h2 className="text-center text-3xl font-bold tracking-tight">Leadership Team</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {leadership.map((leader) => (
            <div key={leader.name} className="rounded-xl border bg-card p-6 text-center">
              <div className="mx-auto mb-4 h-20 w-20 rounded-full bg-muted" />
              <h3 className="font-semibold">{leader.name}</h3>
              <p className="text-sm text-secondary">{leader.title}</p>
              <p className="mt-2 text-sm text-muted-foreground">{leader.bio}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-20 grid grid-cols-1 gap-12 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Company Timeline</h2>
          <ol className="mt-8 space-y-6 border-l pl-6">
            {timeline.map((item) => (
              <li key={item.year} className="relative">
                <span className="absolute -left-[1.65rem] flex h-3 w-3 rounded-full bg-secondary" />
                <p className="font-semibold text-secondary">{item.year}</p>
                <p className="text-muted-foreground">{item.event}</p>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="text-3xl font-bold tracking-tight">Licenses &amp; Certifications</h2>
          <ul className="mt-8 space-y-4">
            {certifications.map((cert) => (
              <li key={cert} className="flex items-start gap-3 rounded-lg border bg-card p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
                <span className="text-sm">{cert}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
