"use client";

import { useActionState, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { useT } from "@/lib/admin-i18n/client";
import { createTestimonial } from "./actions";

type State = { error?: string; success?: boolean };

export function NewTestimonialDialog() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createTestimonial(formData);
      if (result.success) {
        formRef.current?.reset();
        setOpen(false);
      }
      return result;
    },
    {}
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <Plus className="mr-1.5 h-4 w-4" />
        {t("New Testimonial")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("New Testimonial")}</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="space-y-4">
          {state.error && <p className="text-sm text-destructive">{t(state.error)}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">{t("Name")}</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company">{t("Company (optional)")}</Label>
              <Input id="company" name="company" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quote">{t("Quote")}</Label>
            <Textarea id="quote" name="quote" rows={3} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rating">{t("Rating (1-5)")}</Label>
            <Input id="rating" name="rating" type="number" min={1} max={5} defaultValue={5} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="featured" className="h-4 w-4" />
            {t("Feature on homepage")}
          </label>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? t("Saving...") : t("Save Testimonial")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
