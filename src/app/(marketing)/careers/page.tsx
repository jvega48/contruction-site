import { Metadata } from "next";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = {
  title: "Careers",
  alternates: { canonical: "/careers" },
  description: "Join the JLRR Construction team. Send us your application for field and office roles.",
};

export default function CareersPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Careers</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Build your career with a team that values safety, craftsmanship, and
          long-term growth.
        </p>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">Work With Us</h2>
          <p className="mt-6 text-muted-foreground">
            We&apos;re always glad to hear from skilled tradespeople and
            construction professionals. Send us your details with the form and
            we&apos;ll be in touch when a position opens that fits your
            experience.
          </p>
        </div>

        <div>
          <h2 className="text-2xl font-bold">Apply Now</h2>
          <ApplyForm />
        </div>
      </div>
    </div>
  );
}
