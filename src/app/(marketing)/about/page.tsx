import { Metadata } from "next";
import { Award, HeartHandshake, ShieldCheck, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About Us",
  alternates: { canonical: "/about" },
  description:
    "Learn about JLRR Construction, a residential and commercial construction company in Anaheim, California.",
};

const values = [
  { icon: Target, title: "Integrity", description: "We do what we say, and we say what we do." },
  { icon: ShieldCheck, title: "Safety", description: "Safe job sites for our crews, clients, and neighbors." },
  { icon: Award, title: "Craftsmanship", description: "Quality work that stands up to inspection and time." },
  { icon: HeartHandshake, title: "Partnership", description: "We treat every client relationship as a long-term partnership." },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">About JLRR Construction</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          JLRR Construction is a residential and commercial construction
          company based in Anaheim, California.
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
            To be a trusted construction partner in Southern California, known for safety, quality, and long-term client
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

    </div>
  );
}
