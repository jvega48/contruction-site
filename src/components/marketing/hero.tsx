import Link from "next/link";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/nav";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-primary text-primary-foreground">
      <div
        className="absolute inset-0 -z-10 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(120deg, transparent 0%, transparent 60%, var(--secondary) 60%, var(--secondary) 62%, transparent 62%)",
        }}
      />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:py-32 lg:px-8">
        <div className="flex flex-col justify-center gap-6">
          <span className="inline-flex w-fit items-center rounded-full bg-secondary/15 px-3 py-1 text-sm font-medium text-secondary">
            Licensed &amp; Insured General Contractor
          </span>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            {company.tagline}
          </h1>
          <p className="max-w-xl text-lg text-primary-foreground/80">
            Ubices Construction delivers residential and commercial projects
            on time and on budget — from ground-up builds to full-scale
            remodels — backed by a team that treats every job site like it&apos;s
            our own.
          </p>
          <div className="flex flex-wrap gap-4">
            <Button
              size="lg"
              className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
              nativeButton={false} render={<Link href="/contact" />}
            >
              Request a Quote
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
              nativeButton={false} render={<a href={`tel:${company.phone.replace(/[^\d+]/g, "")}`} />}
            >
              <Phone className="mr-2 h-4 w-4" />
              Call Now
            </Button>
            <Button
              size="lg"
              variant="ghost"
              className="text-primary-foreground hover:bg-primary-foreground/10"
              nativeButton={false} render={<Link href="/portfolio" />}
            >
              View Projects
            </Button>
          </div>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-primary-foreground/5 shadow-2xl ring-1 ring-primary-foreground/10 lg:aspect-auto">
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-foreground/10 to-secondary/20 text-primary-foreground/40">
            Project photography goes here
          </div>
        </div>
      </div>
    </section>
  );
}
