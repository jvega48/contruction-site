"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Link2, Link2Off, Mail, Printer, Share2 } from "lucide-react";
import { Btn, Field, inputCls, Notice, Panel } from "@/components/invoicing/ui";
import { useT } from "@/lib/admin-i18n/client";
import { createShareLinkAction, emailInvoiceAction, logInvoiceShared, revokeShareLinkAction } from "../actions";

export function ShareTools({
  invoiceId,
  number,
  canEdit,
  shareUrl,
  emailConfigured,
  customerEmail,
}: {
  invoiceId: string;
  number: string;
  canEdit: boolean;
  shareUrl: string | null;
  emailConfigured: boolean;
  customerEmail: string | null;
}) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [to, setTo] = useState(customerEmail ?? "");
  const [note, setNote] = useState("");
  const frame = useRef<HTMLIFrameElement>(null);
  const pdfUrl = `/admin/invoices/${invoiceId}/pdf`;

  const print = () => {
    setMsg({ tone: "info", text: "Preparing the PDF for printing…" });
    const f = frame.current!;
    f.onload = () => {
      try {
        f.contentWindow?.focus();
        f.contentWindow?.print();
        setMsg(null);
        void logInvoiceShared(invoiceId, "printed");
      } catch {
        window.open(pdfUrl, "_blank");
        setMsg({ tone: "info", text: "The PDF opened in a new tab. Print it from there." });
      }
    };
    f.src = `${pdfUrl}?t=${Date.now()}`;
  };

  const shareFile = () =>
    start(async () => {
      try {
        const res = await fetch(pdfUrl);
        if (!res.ok) throw new Error("Could not load the PDF.");
        const file = new File([await res.blob()], `${number}.pdf`, { type: "application/pdf" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: `Invoice ${number}` });
          await logInvoiceShared(invoiceId, "shared_from_device");
          setMsg({ tone: "ok", text: "Shared." });
        } else {
          setMsg({ tone: "info", text: "This device can't share files directly. Use Download, or copy the secure link." });
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setMsg({ tone: "error", text: e instanceof Error ? e.message : "Sharing failed." });
      }
    });

  const copyLink = (url: string) =>
    start(async () => {
      const full = url.startsWith("http") ? url : `${window.location.origin}${url}`;
      try {
        await navigator.clipboard.writeText(full);
        await logInvoiceShared(invoiceId, "link_copied");
        setMsg({ tone: "ok", text: "Secure link copied. Anyone with this link can open this one invoice's PDF until you turn the link off." });
      } catch {
        setMsg({ tone: "info", text: full });
      }
    });

  return (
    <Panel title={t("Share")}>
      <iframe ref={frame} title={t("Print frame")} className="hidden" />
      <div className="flex flex-wrap gap-2">
        <Btn onClick={print} disabled={pending}><Printer /> {t("Print")}</Btn>
        <Btn onClick={shareFile} disabled={pending}><Share2 /> {t("Share PDF")}</Btn>
        {canEdit &&
          (shareUrl ? (
            <>
              <Btn onClick={() => copyLink(shareUrl)} disabled={pending}><Link2 /> {t("Copy secure link")}</Btn>
              <Btn
                variant="ghost"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await revokeShareLinkAction(invoiceId);
                    if (r.error) return setMsg({ tone: "error", text: r.error });
                    setMsg({ tone: "ok", text: "The secure link no longer works." });
                    router.refresh();
                  })
                }
              >
                <Link2Off /> {t("Turn link off")}
              </Btn>
            </>
          ) : (
            <Btn
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await createShareLinkAction(invoiceId);
                  if (r.error || !r.url) return setMsg({ tone: "error", text: r.error ?? "Could not create the link." });
                  router.refresh();
                  copyLink(r.url);
                })
              }
            >
              <Link2 /> {t("Create secure link")}
            </Btn>
          ))}
        {canEdit &&
          (emailConfigured ? (
            <Btn onClick={() => setEmailOpen((o) => !o)}><Mail /> {t("Email")}</Btn>
          ) : (
            <span className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-dashed px-3 text-sm text-muted-foreground" title={t("Email sending (Resend) is not configured")}>
              <Mail className="size-4" /> {t("Email not set up")}
            </span>
          ))}
      </div>
      {emailOpen && emailConfigured && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label={t("Send to")} htmlFor="email-to">
            <input id="email-to" type="email" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field label={t("Message (optional)")} htmlFor="email-note" className="sm:col-span-2">
            <textarea id="email-note" rows={3} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <Btn
              variant="primary"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await emailInvoiceAction(invoiceId, { to, message: note });
                  if (r.error) return setMsg({ tone: "error", text: r.error });
                  setMsg({ tone: "ok", text: `Emailed to ${to}.` });
                  setEmailOpen(false);
                  router.refresh();
                })
              }
            >
              {pending ? t("Sending…") : t("Send email with PDF")}
            </Btn>
            <Btn onClick={() => setEmailOpen(false)}>{t("Cancel")}</Btn>
          </div>
        </div>
      )}
      {msg && <div className="mt-4"><Notice tone={msg.tone}>{t(msg.text)}</Notice></div>}
    </Panel>
  );
}
