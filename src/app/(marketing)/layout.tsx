import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { company } from "@/lib/nav";
import { isAuthConfigured } from "@/lib/auth-config";

// schema.org business details. Only facts the company has confirmed.
const businessJsonLd = {
  "@context": "https://schema.org",
  "@type": "GeneralContractor",
  name: company.name,
  url: company.url,
  email: company.email,
  identifier: { "@type": "PropertyValue", name: "CSLB License Number", value: company.licenseNumber },
  telephone: "+1-714-659-7600",
  address: { "@type": "PostalAddress", ...company.postalAddress },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd) }}
      />
      <Header showPortal={isAuthConfigured()} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
