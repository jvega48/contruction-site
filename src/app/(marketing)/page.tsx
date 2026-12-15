import type { Metadata } from "next";
import { Hero } from "@/components/marketing/hero";
import { ServicesPreview } from "@/components/marketing/services-preview";
import { FeaturedProjects } from "@/components/marketing/featured-projects";
import { Testimonials } from "@/components/marketing/testimonials";
import { Faq } from "@/components/marketing/faq";
import { BlogPreview } from "@/components/marketing/blog-preview";
import { ContactSection } from "@/components/marketing/contact-section";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <Hero />
      <ServicesPreview />
      <FeaturedProjects />
      <Testimonials />
      <Faq />
      <BlogPreview />
      <ContactSection />
    </>
  );
}
