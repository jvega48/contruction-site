import { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Globe, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/nav";

export const metadata: Metadata = {
  title: "About Us",
  alternates: { canonical: "/about" },
  description: "About JLRR Construction, Anaheim, California: how to reach us and company contact details.",
};

// Only confirmed company facts appear here. Company history, team
// and other credentials are added once the owner confirms them.
const details = [
  { icon: BadgeCheck, label: "California contractor license (CSLB)", value: `# ${company.licenseNumber}` },
  { icon: Phone, label: "Phone", value: company.phone, href: company.phoneHref },
  { icon: Mail, label: "Email", value: company.email, href: `mailto:${company.email}` },
  { icon: MapPin, label: "Mailing address", value: company.address },
  { icon: Globe, label: "Website", value: company.url.replace(/^https:\/\//, ""), href: company.url },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary">{company.location}</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">About {company.name}</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          {company.name} is a construction company with its mailing address in
          Anaheim, California. Whether your project is in the planning stage or
          ready to begin, the best place to start is a conversation with us.
        </p>
      </div>

      <div className="mt-14 rounded-2xl border bg-card p-6 shadow-sm sm:p-10">
        <h2 className="text-xl font-semibold">Company details</h2>
        <dl className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {details.map((d) => (
            <div key={d.label} className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                <d.icon className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{d.label}</dt>
                <dd className="mt-1 break-words font-medium">
                  {d.href ? <a href={d.href} className="hover:underline">{d.value}</a> : d.value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-14 rounded-2xl bg-primary px-8 py-12 text-center text-primary-foreground">
        <h2 className="text-2xl font-bold sm:text-3xl">Have a project in mind?</h2>
        <p className="mx-auto mt-3 max-w-xl text-primary-foreground/80">
          Tell us about it and we&apos;ll follow up to talk it through.
        </p>
        <Button
          size="lg"
          className="mt-6 bg-secondary text-secondary-foreground hover:bg-secondary/90"
          nativeButton={false}
          render={<Link href="/contact" />}
        >
          Contact Us
        </Button>
      </div>
    </div>
  );
}
