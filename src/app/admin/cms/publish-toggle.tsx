"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { togglePublishBlogPost } from "./actions";

export function PublishToggle({ postId, published }: { postId: string; published: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant={published ? "outline" : "default"}
      disabled={pending}
      onClick={() => startTransition(() => { togglePublishBlogPost(postId, !published); })}
    >
      {published ? "Unpublish" : "Publish"}
    </Button>
  );
}
