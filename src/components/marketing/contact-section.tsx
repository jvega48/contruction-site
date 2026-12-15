import { Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/nav";
import { isEmailConfigured } from "@/lib/email";
import { ContactFormCard } from "./contact-form-card";

export function ContactSection({
  heading = "Get In Touch",
  asPageHeading = false,
}: {
  heading?: string;
  /** Render the heading as the page's h1 (on the Contact page). */
  asPageHeading?: boolean;
}) {
  const Heading = asPageHeading ? "h1" : "h2";
  // The form is shown only when submissions can actually be delivered.
  const formEnabled = isEmailConfigured();

  return (
    <section id="contact" className="bg-muted/30 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Heading className="text-3xl font-bold tracking-tight sm:text-4xl">{heading}</Heading>
          <p className="mt-4 text-muted-foreground">
            Tell us about your project: the location, the work you have in mind and your timing.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2">
          {formEnabled ? (
            <ContactFormCard />
          ) : (
            <div className="flex flex-col justify-center rounded-xl border bg-card p-8 shadow-sm">
              <h3 className="text-xl font-semibold">Email or call us</h3>
              <p className="mt-3 text-muted-foreground">
                Send your project details to{" "}
                <a href={`mailto:${company.email}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                  {company.email}
                </a>{" "}
                or call{" "}
                <a href={company.phoneHref} className="font-medium text-foreground underline-offset-4 hover:underline">
                  {company.phone}
                </a>
                . Plans or photos are welcome as attachments.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button
                  size="lg"
                  className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
                  nativeButton={false}
                  render={<a href={`mailto:${company.email}?subject=${encodeURIComponent("Project inquiry")}`} />}
                >
                  <Mail className="mr-2 h-4 w-4" aria-hidden />
                  Email Us
                </Button>
                <Button size="lg" variant="outline" nativeButton={false} render={<a href={company.phoneHref} />}>
                  <Phone className="mr-2 h-4 w-4" aria-hidden />
                  Call {company.phone}
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-4 rounded-xl border bg-card p-6 shadow-sm sm:p-8">
            <h3 className="text-xl font-semibold">{company.name}</h3>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 shrink-0 text-secondary" aria-hidden />
              <a href={company.phoneHref} className="hover:underline">{company.phone}</a>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 shrink-0 text-secondary" aria-hidden />
              <a href={`mailto:${company.email}`} className="break-all hover:underline">{company.email}</a>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden />
              <span>
                <span className="block text-xs uppercase tracking-wide text-muted-foreground">Mailing address</span>
                {company.address}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
