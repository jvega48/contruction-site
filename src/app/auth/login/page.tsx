import Link from "next/link";
import { Metadata } from "next";
import { login, loginWithOAuth } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Sign In | Ubices Construction",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; redirectTo?: string }>;
}) {
  const { error, message } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription>Sign in to your Ubices Construction account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
              {message}
            </p>
          )}

          <form action={login} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required placeholder="you@company.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required />
            </div>
            <Button type="submit" className="w-full">
              Sign In
            </Button>
          </form>

          <div className="relative py-2 text-center text-xs text-muted-foreground">
            <span className="bg-card relative z-10 px-2">or continue with</span>
            <div className="absolute inset-x-0 top-1/2 border-t" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <form action={async () => { "use server"; await loginWithOAuth("google"); }}>
              <Button variant="outline" type="submit" className="w-full">
                Google
              </Button>
            </form>
            <form action={async () => { "use server"; await loginWithOAuth("azure"); }}>
              <Button variant="outline" type="submit" className="w-full">
                Microsoft
              </Button>
            </form>
          </div>

          <div className="flex justify-between text-sm text-muted-foreground">
            <Link href="/auth/reset-password" className="hover:text-foreground">
              Forgot password?
            </Link>
            <Link href="/auth/signup" className="hover:text-foreground">
              Create account
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
