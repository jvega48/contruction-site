"use server";

import { revalidatePath } from "next/cache";
import { getPortalSession } from "@/lib/portal-auth";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function uploadDocument(formData: FormData) {
  const { client } = await getPortalSession();
  const file = formData.get("file") as File | null;
  const category = (formData.get("category") as string) || "photo";

  if (!file || file.size === 0) {
    return { error: "Choose a file to upload" };
  }

  const supabase = await createClient("customer");
  const path = `clients/${client.id}/${Date.now()}-${file.name}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(path, file);

  if (uploadError) {
    return { error: uploadError.message };
  }

  const { data: publicUrl } = supabase.storage.from("documents").getPublicUrl(path);

  await prisma.document.create({
    data: {
      name: file.name,
      category,
      url: publicUrl.publicUrl,
      clientId: client.id,
    },
  });

  revalidatePath("/portal/documents");
  return { success: true };
}
