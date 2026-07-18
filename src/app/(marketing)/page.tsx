import { Hero } from "@/components/marketing/hero";
import { Stats } from "@/components/marketing/stats";
import { ServicesPreview } from "@/components/marketing/services-preview";
import { FeaturedProjects } from "@/components/marketing/featured-projects";
import { WhyChooseUs } from "@/components/marketing/why-choose-us";
import { Testimonials } from "@/components/marketing/testimonials";
import { Faq } from "@/components/marketing/faq";
import { BlogPreview } from "@/components/marketing/blog-preview";
import { ContactSection } from "@/components/marketing/contact-section";

export default function Home() {
  return (
    <>
      <Hero />
      <Stats />
      <ServicesPreview />
      <FeaturedProjects />
      <WhyChooseUs />
      <Testimonials />
      <Faq />
      <BlogPreview />
      <ContactSection />
    </>
  );
}
