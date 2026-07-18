import { Award, Clock, ShieldCheck, Users } from "lucide-react";

const reasons = [
  { icon: Award, title: "Licensed & Certified", description: "Fully licensed, bonded, and insured in every jurisdiction we build in." },
  { icon: Clock, title: "On-Time Delivery", description: "98% of projects finished on or ahead of schedule over the last 5 years." },
  { icon: ShieldCheck, title: "Safety First", description: "OSHA-compliant job sites with zero lost-time incidents in 2025." },
  { icon: Users, title: "In-House Trades", description: "Our own crews for framing, electrical, plumbing, and finish work." },
];

export function WhyChooseUs() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Why Choose Ubices Construction</h2>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {reasons.map((reason) => (
          <div key={reason.title} className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <reason.icon className="h-6 w-6" />
            </div>
            <h3 className="font-semibold">{reason.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{reason.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
