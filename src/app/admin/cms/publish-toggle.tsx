"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/admin-i18n/client";
import { togglePublishBlogPost } from "./actions";

export function PublishToggle({ postId, published }: { postId: string; published: boolean }) {
  const { t } = useT();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant={published ? "outline" : "default"}
      disabled={pending}
      onClick={() => startTransition(() => { togglePublishBlogPost(postId, !published); })}
    >
      {published ? t("Unpublish") : t("Publish")}
    </Button>
  );
}
