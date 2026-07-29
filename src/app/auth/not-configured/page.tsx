import Link from "next/link";
import { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Sign-In Not Configured | Ubices Construction",
};

export default function AuthNotConfiguredPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Sign-in isn&apos;t set up yet</CardTitle>
          <CardDescription>
            This deployment doesn&apos;t have Supabase authentication configured, so the
            client, admin, and employee portals aren&apos;t available. The marketing site
            and public REST API still work normally.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button render={<Link href="/" />} nativeButton={false} className="w-full">
            Back to homepage
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
