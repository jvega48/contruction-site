import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "What kinds of projects do you take on?",
    answer: "Residential and commercial construction, including new builds, remodels, and renovations. Tell us about your project and we'll let you know how we can help.",
  },
  {
    question: "Do you serve my area?",
    answer: "We're based in Anaheim, California. Contact us with your project location and we'll confirm.",
  },
  {
    question: "How do I request an estimate?",
    answer: "Use the contact form, email info@jlrrconstruction.com, or call 714-659-7600, and include as much detail about your project as you can.",
  },
  {
    question: "How long does a typical remodel take?",
    answer: "It depends on scope. We'll give you a timeline for your specific project with your estimate.",
  },
];

export function Faq() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Frequently Asked Questions</h2>
      </div>

      <Accordion className="mt-10 w-full">
        {faqs.map((faq, i) => (
          <AccordionItem key={faq.question} value={i}>
            <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
