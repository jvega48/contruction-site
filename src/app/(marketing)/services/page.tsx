import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Services",
  robots: { index: false },
};

// The company's list of services has not been confirmed yet, so there is no
// services page. Old links land on the contact page instead of a 404. Restore
// a real page here (and in mainNav and the sitemap) once services are confirmed.
export default function ServicesPage() {
  redirect("/contact");
}
