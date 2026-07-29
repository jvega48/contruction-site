import { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin } from "lucide-react";
import { ApplyForm } from "./apply-form";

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
          <ApplyForm />
        </div>
      </div>
    </div>
  );
}
