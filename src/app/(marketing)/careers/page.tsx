import { Metadata } from "next";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/nav";
import { isEmailConfigured } from "@/lib/email";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = {
  title: "Careers",
  alternates: { canonical: "/careers" },
  description: "Interested in working with JLRR Construction? Send us your details.",
};

export default function CareersPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Careers</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Interested in working with {company.name}? We&apos;d like to hear from you.
        </p>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">Work With Us</h2>
          <p className="mt-6 text-muted-foreground">
            There are no open positions listed right now. If you&apos;re a
            tradesperson or construction professional, send us your details
            and we&apos;ll keep them on file for when a position opens that
            fits your experience.
          </p>
        </div>

        <div>
          <h2 className="text-2xl font-bold">Send Your Details</h2>
          {/* The form is shown only when applications can actually be delivered. */}
          {isEmailConfigured() ? (
            <ApplyForm />
          ) : (
            <div className="mt-6 rounded-xl border bg-card p-6 shadow-sm">
              <p className="text-muted-foreground">
                Email your name, the kind of work you do, your experience and a
                resume if you have one to{" "}
                <a href={`mailto:${company.email}`} className="font-medium text-foreground hover:underline">
                  {company.email}
                </a>
                .
              </p>
              <Button
                className="mt-5 bg-secondary text-secondary-foreground hover:bg-secondary/90"
                nativeButton={false}
                render={<a href={`mailto:${company.email}?subject=${encodeURIComponent("Job inquiry")}`} />}
              >
                <Mail className="mr-2 h-4 w-4" aria-hidden />
                Email Your Details
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
