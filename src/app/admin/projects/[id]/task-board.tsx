"use client";

import { useActionState, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useT } from "@/lib/admin-i18n/client";
import { createTask, updateTaskStatus } from "../actions";
import type { TaskStatus } from "@/generated/prisma/enums";

type Task = { id: string; title: string; status: TaskStatus; assignee: { fullName: string } | null };
type Assignee = { id: string; fullName: string };

const columns: TaskStatus[] = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"];
const columnLabel: Record<TaskStatus, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  BLOCKED: "Blocked",
  DONE: "Done",
};

function TaskStatusSelect({ task, projectId }: { task: Task; projectId: string }) {
  const { t, lang } = useT();
  const [pending, startTransition] = useTransition();
  return (
    <Select
      value={task.status}
      disabled={pending}
      onValueChange={(value) =>
        startTransition(() => { updateTaskStatus(task.id, projectId, value as TaskStatus); })
      }
    >
      <SelectTrigger className="h-7 w-full text-xs">
        <SelectValue>{(v: TaskStatus) => (lang === "es" ? t(columnLabel[v]) : v)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {columns.map((c) => (
          <SelectItem key={c} value={c}>
            {t(columnLabel[c])}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type State = { error?: string };

function AddTaskForm({ projectId, assignees }: { projectId: string; assignees: Assignee[] }) {
  const { t } = useT();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<State, FormData>(
    async (_prev, formData) => {
      const result = await createTask(formData);
      if (result.success) formRef.current?.reset();
      return result ?? {};
    },
    {}
  );

  return (
    <form ref={formRef} action={formAction} className="flex flex-wrap items-end gap-2 rounded-lg border bg-card p-3">
      <input type="hidden" name="projectId" value={projectId} />
      <Input name="title" placeholder={t("New task title")} required className="flex-1" />
      <Select name="assigneeId">
        <SelectTrigger className="w-40">
          <SelectValue placeholder={t("Assignee")} />
        </SelectTrigger>
        <SelectContent>
          {assignees.map((a) => (
            <SelectItem key={a.id} value={a.id}>
              {a.fullName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" disabled={pending} size="sm">
        {t("Add")}
      </Button>
      {state.error && <p className="w-full text-xs text-destructive">{t(state.error)}</p>}
    </form>
  );
}

export function TaskBoard({
  projectId,
  tasks,
  assignees,
}: {
  projectId: string;
  tasks: Task[];
  assignees: Assignee[];
}) {
  const { t } = useT();
  return (
    <div className="space-y-4">
      <AddTaskForm projectId={projectId} assignees={assignees} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {columns.map((column) => {
          const columnTasks = tasks.filter((task) => task.status === column);
          return (
            <div key={column} className="space-y-2">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>{t(columnLabel[column])}</span>
                <span className="text-xs text-muted-foreground">{columnTasks.length}</span>
              </div>
              <div className="space-y-2">
                {columnTasks.map((task) => (
                  <div key={task.id} className="space-y-2 rounded-lg border bg-card p-2">
                    <p className="text-sm">{task.title}</p>
                    {task.assignee && (
                      <p className="text-xs text-muted-foreground">{task.assignee.fullName}</p>
                    )}
                    <TaskStatusSelect task={task} projectId={projectId} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
