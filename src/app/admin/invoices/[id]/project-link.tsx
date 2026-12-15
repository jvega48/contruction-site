"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { btn, inputCls } from "@/components/invoicing/ui";
import { linkInvoiceProject } from "../actions";

export function ProjectLink({
  invoiceId,
  current,
  projects,
  canEdit,
}: {
  invoiceId: string;
  current: { id: string; name: string } | null;
  projects: { id: string; name: string }[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(current?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!editing) {
    return (
      <dd className="flex flex-wrap items-center gap-2">
        {current ? (
          <Link href={`/admin/projects/${current.id}`} className="font-medium text-secondary underline-offset-4 hover:underline">
            {current.name}
          </Link>
        ) : (
          <span className="text-muted-foreground">Not linked</span>
        )}
        {canEdit && (
          <button type="button" className="text-xs font-semibold underline underline-offset-4" onClick={() => setEditing(true)}>
            {current ? "Change" : "Link to a project"}
          </button>
        )}
      </dd>
    );
  }

  return (
    <dd className="space-y-2">
      <select aria-label="Project" className={inputCls} value={value} onChange={(e) => setValue(e.target.value)}>
        <option value="">No project</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
      <div className="flex gap-2">
        <button
          type="button"
          className={btn("dark", "min-h-9")}
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const r = await linkInvoiceProject(invoiceId, value || null);
              if (r.error) return setError(r.error);
              setEditing(false);
              router.refresh();
            })
          }
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" className={btn("ghost", "min-h-9")} onClick={() => setEditing(false)}>
          Cancel
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </dd>
  );
}
