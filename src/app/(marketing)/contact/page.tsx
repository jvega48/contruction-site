import { Metadata } from "next";
import { ContactSection } from "@/components/marketing/contact-section";

export const metadata: Metadata = {
  title: "Contact",
  alternates: { canonical: "/contact" },
  description: "Get in touch with JLRR Construction to request a project estimate.",
};

export default function ContactPage() {
  return (
    <ContactSection heading="Contact Us" asPageHeading />
  );
}
