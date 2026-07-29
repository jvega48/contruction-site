"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitApplication, type CareersFormState } from "./actions";

const initialState: CareersFormState = {};

export function ApplyForm() {
  const [state, formAction, pending] = useActionState(submitApplication, initialState);

  return (
    <form action={formAction} className="mt-6 space-y-4 rounded-xl border bg-card p-6 shadow-sm">
      {state.success && (
        <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
          Thanks for applying! We&apos;ll be in touch if there&apos;s a fit.
        </p>
      )}
      {state.error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="position">Position applying for</Label>
        <Input id="position" name="position" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="resume">Resume link (Google Drive, Dropbox, etc.)</Label>
        <Input id="resume" name="resume" type="url" placeholder="https://" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="message">Tell us about yourself</Label>
        <Textarea id="message" name="message" rows={4} />
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Submitting..." : "Submit Application"}
      </Button>
    </form>
  );
}
