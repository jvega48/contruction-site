"use client";

import { useActionState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { company } from "@/lib/nav";
import { submitContactForm, type ContactFormState } from "./contact-form";

const initialState: ContactFormState = {};

export function ContactSection() {
  const [state, formAction, pending] = useActionState(submitContactForm, initialState);

  return (
    <section id="contact" className="bg-muted/30 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Get In Touch</h2>
          <p className="mt-4 text-muted-foreground">
            Tell us about your project and a project manager will follow up within one business day.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2">
          <form action={formAction} className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
            {state.success && (
              <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
                Thanks! We received your message and will be in touch soon.
              </p>
            )}
            {state.error && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {state.error}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone (optional)</Label>
              <Input id="phone" name="phone" type="tel" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Tell us about your project</Label>
              <Textarea id="message" name="message" rows={5} required />
            </div>
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? "Sending..." : "Send Message"}
            </Button>
          </form>

          <div className="space-y-6">
            <div className="space-y-3 rounded-xl border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-secondary" />
                <span>{company.phone}</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-secondary" />
                <span>{company.email}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
                <span>{company.address}</span>
              </div>
              <p className="pl-8 text-sm text-muted-foreground">{company.hours}</p>
            </div>

            <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl border bg-card text-sm text-muted-foreground shadow-sm">
              Google Maps embed goes here
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
