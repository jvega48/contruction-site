import { ClipboardList, MessageSquare, PhoneCall } from "lucide-react";
import { company } from "@/lib/nav";

const steps = [
  {
    icon: PhoneCall,
    title: "Reach out",
    body: `Call ${company.phone}, or email ${company.email}.`,
  },
  {
    icon: ClipboardList,
    title: "Share the details",
    body: "Tell us the project location, the work you have in mind and your timing. Plans or photos help if you have them.",
  },
  {
    icon: MessageSquare,
    title: "Talk it through",
    body: "We'll follow up to discuss the scope of your project and the next steps.",
  },
];

export function GettingStarted() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Starting a Project</h2>
        <p className="mt-4 text-muted-foreground">
          The quickest way to get a project moving is a direct conversation.
        </p>
      </div>
      <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        {steps.map((step, i) => (
          <li key={step.title} className="relative rounded-xl border bg-card p-6 shadow-sm">
            <span className="absolute right-6 top-6 text-4xl font-bold text-muted-foreground/20" aria-hidden>
              {i + 1}
            </span>
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
              <step.icon className="h-5 w-5" aria-hidden />
            </span>
            <h3 className="text-lg font-semibold">{step.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
