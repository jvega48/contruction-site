"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { submitSafetyChecklist } from "../actions";

type State = { error?: string; success?: boolean };
type Project = { id: string; name: string };

const checklistItems: { key: string; label: string }[] = [
  { key: "hardHatWorn", label: "Hard hats worn on site" },
  { key: "eyeProtectionWorn", label: "Eye protection worn where required" },
  { key: "siteHazardsClear", label: "Site walkway and hazards clear" },
  { key: "toolsInspected", label: "Power tools inspected before use" },
  { key: "firstAidAccessible", label: "First aid kit accessible" },
];

export function ChecklistForm({ projects }: { projects: Project[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await submitSafetyChecklist(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-4 rounded-lg border bg-card p-4">
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.success && <p className="text-sm text-secondary">Checklist submitted.</p>}

      <Select name="projectId" required>
        <SelectTrigger>
          <SelectValue placeholder="Select project" />
        </SelectTrigger>
        <SelectContent>
          {projects.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="space-y-2">
        {checklistItems.map((item) => (
          <label key={item.key} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={item.key} className="h-4 w-4" />
            {item.label}
          </label>
        ))}
      </div>

      <Textarea name="notes" placeholder="Additional notes (optional)" rows={2} />
      <Button type="submit" disabled={pending}>
        {pending ? "Submitting..." : "Submit Checklist"}
      </Button>
    </form>
  );
}
