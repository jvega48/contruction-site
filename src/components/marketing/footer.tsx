import Link from "next/link";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Mail, MapPin, Phone } from "lucide-react";
import { company, mainNav } from "@/lib/nav";

export function Footer() {
  return (
    <footer className="border-t bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2 font-bold">
            <CompanyLogo className="h-16 p-1" />
            <span className="text-lg">{company.name}</span>
          </div>
          <p className="text-sm text-primary-foreground/70">{company.location}</p>
          <p className="text-sm font-medium text-primary-foreground/90">{company.license}</p>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-primary-foreground/60">
            Company
          </h3>
          <ul className="space-y-2 text-sm">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-primary-foreground/80 hover:text-primary-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-primary-foreground/60">
            Contact
          </h3>
          <ul className="space-y-3 text-sm text-primary-foreground/80">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <span className="sr-only">Mailing address: </span>
                {company.address}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0" />
              <a href={company.phoneHref} className="hover:underline">{company.phone}</a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0" />
              <a href={`mailto:${company.email}`} className="hover:underline">{company.email}</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-primary-foreground/10 py-6">
        <p className="mx-auto max-w-7xl px-4 text-center text-xs text-primary-foreground/60 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} {company.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
