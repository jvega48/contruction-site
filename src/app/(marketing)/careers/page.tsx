import { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "Careers",
  description: "Join the Ubices Construction team — open positions in the field and office.",
};

const openings = [
  { title: "Foreman - Residential", location: "Denver, CO", type: "Full-time" },
  { title: "Licensed Electrician", location: "Aurora, CO", type: "Full-time" },
  { title: "Project Manager - Commercial", location: "Denver, CO", type: "Full-time" },
  { title: "Estimator", location: "Denver, CO", type: "Full-time" },
  { title: "Framing Carpenter", location: "Boulder, CO", type: "Full-time" },
];

async function submitApplication(formData: FormData) {
  "use server";
  // TODO: wire to applicant tracking / email once configured.
  console.log("New job application:", Object.fromEntries(formData));
}

export default function CareersPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Careers</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          Build your career with a team that values safety, craftsmanship, and
          long-term growth.
        </p>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">Open Positions</h2>
          <div className="mt-6 space-y-4">
            {openings.map((job) => (
              <Card key={job.title}>
                <CardHeader>
                  <CardTitle className="text-base">{job.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {job.location}
                  </span>
                  <span>{job.type}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold">Apply Now</h2>
          <form action={submitApplication} className="mt-6 space-y-4 rounded-xl border bg-card p-6 shadow-sm">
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
            <Button type="submit" className="w-full">
              Submit Application
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
