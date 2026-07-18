"use client";

import { useActionState, useState, useTransition } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enrollMfa, verifyMfaEnrollment, unenrollMfa } from "@/app/account/actions";

type Factor = { id: string; status: string };
type VerifyState = { error?: string; success?: boolean };

export function MfaSettings({ factors }: { factors: Factor[] }) {
  const verifiedFactor = factors.find((f) => f.status === "verified");
  const [enrolling, setEnrolling] = useState(false);
  const [enrollData, setEnrollData] = useState<{ factorId: string; qrCode: string } | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [unenrollPending, startUnenroll] = useTransition();

  const [verifyState, verifyAction, verifyPending] = useActionState<VerifyState, FormData>(
    async (_prev, formData) => (await verifyMfaEnrollment(formData)) ?? {},
    {}
  );

  function startEnrollment() {
    setEnrollError(null);
    startTransition(async () => {
      const result = await enrollMfa();
      if (result.error) {
        setEnrollError(result.error);
      } else if (result.qrCode && result.factorId) {
        setEnrollData({ factorId: result.factorId, qrCode: result.qrCode });
        setEnrolling(true);
      }
    });
  }

  if (verifiedFactor) {
    return (
      <div className="space-y-3 rounded-lg border bg-card p-4">
        <h3 className="text-sm font-semibold">Two-Factor Authentication</h3>
        <p className="text-sm text-secondary">Enabled — your account is protected with an authenticator app.</p>
        <Button
          variant="outline"
          size="sm"
          disabled={unenrollPending}
          onClick={() => startUnenroll(() => { unenrollMfa(verifiedFactor.id); })}
        >
          {unenrollPending ? "Disabling..." : "Disable 2FA"}
        </Button>
      </div>
    );
  }

  if (enrolling && enrollData) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-4">
        <h3 className="text-sm font-semibold">Set Up Two-Factor Authentication</h3>
        <p className="text-sm text-muted-foreground">
          Scan this QR code with an authenticator app (Google Authenticator, 1Password, Authy), then enter the code below.
        </p>
        <Image
          src={enrollData.qrCode}
          alt="Scan this QR code with your authenticator app"
          width={200}
          height={200}
          unoptimized
          className="rounded-md border bg-white p-2"
        />
        <form action={verifyAction} className="space-y-3">
          <input type="hidden" name="factorId" value={enrollData.factorId} />
          {verifyState.error && <p className="text-sm text-destructive">{verifyState.error}</p>}
          {verifyState.success && <p className="text-sm text-secondary">Two-factor authentication enabled.</p>}
          <div className="space-y-1.5">
            <Label htmlFor="code">Verification code</Label>
            <Input id="code" name="code" inputMode="numeric" maxLength={6} placeholder="123456" required />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={verifyPending}>
              {verifyPending ? "Verifying..." : "Verify & Enable"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEnrolling(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border bg-card p-4">
      <h3 className="text-sm font-semibold">Two-Factor Authentication</h3>
      <p className="text-sm text-muted-foreground">
        Add an extra layer of security to your account using an authenticator app.
      </p>
      {enrollError && <p className="text-sm text-destructive">{enrollError}</p>}
      <Button size="sm" disabled={pending} onClick={startEnrollment}>
        {pending ? "Starting..." : "Enable 2FA"}
      </Button>
    </div>
  );
}
