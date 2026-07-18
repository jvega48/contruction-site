"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { clockIn, clockOut } from "./actions";

type State = { error?: string; success?: boolean };

export function ClockWidget({ isClockedIn }: { isClockedIn: boolean }) {
  const [locating, setLocating] = useState(false);
  const [clockInState, clockInAction, clockInPending] = useActionState<State, FormData>(
    async (_prev, formData) => (await clockIn(formData)) ?? {},
    {}
  );
  const [clockOutState, clockOutAction, clockOutPending] = useActionState<State, FormData>(
    async (_prev, formData) => (await clockOut(formData)) ?? {},
    {}
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    if (!navigator.geolocation) return;

    e.preventDefault();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        (form.elements.namedItem("lat") as HTMLInputElement).value = String(position.coords.latitude);
        (form.elements.namedItem("lng") as HTMLInputElement).value = String(position.coords.longitude);
        setLocating(false);
        form.requestSubmit();
      },
      () => {
        setLocating(false);
        form.requestSubmit();
      },
      { timeout: 5000 }
    );
  }

  const error = clockInState.error ?? clockOutState.error;

  return (
    <div className="space-y-3 rounded-xl border bg-card p-6">
      <p className="text-sm text-muted-foreground">
        {isClockedIn ? "You're currently clocked in." : "You're currently clocked out."}
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {isClockedIn ? (
        <form action={clockOutAction} onSubmit={handleSubmit}>
          <input type="hidden" name="lat" />
          <input type="hidden" name="lng" />
          <Button type="submit" size="lg" variant="outline" className="w-full" disabled={clockOutPending || locating}>
            {locating ? "Getting location..." : clockOutPending ? "Clocking out..." : "Clock Out"}
          </Button>
        </form>
      ) : (
        <form action={clockInAction} onSubmit={handleSubmit}>
          <input type="hidden" name="lat" />
          <input type="hidden" name="lng" />
          <Button type="submit" size="lg" className="w-full" disabled={clockInPending || locating}>
            {locating ? "Getting location..." : clockInPending ? "Clocking in..." : "Clock In"}
          </Button>
        </form>
      )}
    </div>
  );
}
