import { Metadata } from "next";
import { ContactSection } from "@/components/marketing/contact-section";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Ubices Construction for a free project estimate.",
};

export default function ContactPage() {
  return (
    <div className="pt-10">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Contact Us</h1>
      </div>
      <ContactSection />
    </div>
  );
}
