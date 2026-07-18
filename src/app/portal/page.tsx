import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";

export default async function PortalPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirectTo=/portal");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">Client Portal</h1>
      <p className="text-muted-foreground">
        Signed in as {user.email}. Project tracking, invoices, and document
        access land here next.
      </p>
      <form action={logout}>
        <Button variant="outline" type="submit">
          Sign Out
        </Button>
      </form>
    </div>
  );
}
