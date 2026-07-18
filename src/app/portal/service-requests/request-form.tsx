"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { submitServiceRequest } from "./actions";

type State = { error?: string; success?: boolean };
type Project = { id: string; name: string };

export function ServiceRequestForm({ projects }: { projects: Project[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await submitServiceRequest(formData);
      if (result.success) {
        formRef.current?.reset();
      }
      return result;
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-4 rounded-lg border bg-card p-6">
      {state.success && (
        <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
          Request submitted. We&apos;ll follow up soon.
        </p>
      )}
      {state.error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="type">Request type</Label>
          <Select name="type" defaultValue="SERVICE">
            <SelectTrigger id="type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SERVICE">Service Request</SelectItem>
              <SelectItem value="WARRANTY">Warranty Claim</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {projects.length > 0 && (
          <div className="space-y-1.5">
            <Label htmlFor="projectId">Related project (optional)</Label>
            <Select name="projectId">
              <SelectTrigger id="projectId">
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subject">Subject</Label>
        <Input id="subject" name="subject" required />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={4} required />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Submitting..." : "Submit Request"}
      </Button>
    </form>
  );
}
