import Link from "next/link";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { company } from "@/lib/nav";

/** Shared frame of the customer sign-in pages. */
export function CustomerAuthShell({
  title,
  description,
  error,
  message,
  children,
}: {
  title: string;
  description: string;
  error?: string;
  message?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/40 px-4 py-10">
      <Link href="/" className="flex items-center gap-2 font-bold">
        <CompanyLogo />
        <span className="text-lg">{company.name}</span>
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">
            <h1>{title}</h1>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          {message && <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">{message}</p>}
          {children}
        </CardContent>
      </Card>
      <p className="max-w-md text-center text-sm text-muted-foreground">
        Need access or help? Call{" "}
        <a href={company.phoneHref} className="text-foreground underline underline-offset-4">{company.phone}</a> or email{" "}
        <a href={`mailto:${company.email}`} className="text-foreground underline underline-offset-4">{company.email}</a>.
      </p>
    </div>
  );
}
