import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/nav";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-primary text-primary-foreground">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(120deg, transparent 0%, transparent 60%, var(--secondary) 60%, var(--secondary) 62%, transparent 62%)",
        }}
      />
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-5 lg:py-28 lg:px-8">
        <div className="flex flex-col gap-6 lg:col-span-3">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary">
            {company.location}
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            {company.name}
          </h1>
          <p className="max-w-xl text-lg text-primary-foreground/80">
            Planning a construction project? Talk with us directly. Call, email,
            or send us your project details and we&apos;ll follow up to discuss
            what you have in mind.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
              nativeButton={false}
              render={<Link href="/contact" />}
            >
              Request a Quote
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
              nativeButton={false}
              render={<a href={company.phoneHref} />}
            >
              <Phone className="mr-2 h-4 w-4" aria-hidden />
              Call {company.phone}
            </Button>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="rounded-2xl bg-primary-foreground/[0.06] p-6 shadow-2xl ring-1 ring-primary-foreground/15 backdrop-blur sm:p-8">
            <h2 className="text-lg font-semibold">Contact {company.name}</h2>
            <ul className="mt-6 space-y-5">
              <li>
                <a href={company.phoneHref} className="group flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <Phone className="h-5 w-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-xs uppercase tracking-wide text-primary-foreground/60">Phone</span>
                    <span className="text-lg font-medium group-hover:underline">{company.phone}</span>
                  </span>
                </a>
              </li>
              <li>
                <a href={`mailto:${company.email}`} className="group flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <Mail className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs uppercase tracking-wide text-primary-foreground/60">Email</span>
                    <span className="break-all text-lg font-medium group-hover:underline">{company.email}</span>
                  </span>
                </a>
              </li>
              <li className="flex items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <MapPin className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-xs uppercase tracking-wide text-primary-foreground/60">Mailing address</span>
                  <span className="font-medium">{company.address}</span>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
