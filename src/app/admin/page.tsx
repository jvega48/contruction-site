import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirectTo=/admin");
  }

  const profile = await prisma.user.findUnique({ where: { id: user.id } });

  if (!profile || !["ADMINISTRATOR", "OFFICE_MANAGER"].includes(profile.role)) {
    redirect("/portal");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      <p className="text-muted-foreground">
        Signed in as {profile.fullName} ({profile.role}). CRM, projects,
        invoicing, and reporting modules land here next.
      </p>
      <form action={logout}>
        <Button variant="outline" type="submit">
          Sign Out
        </Button>
      </form>
    </div>
  );
}
