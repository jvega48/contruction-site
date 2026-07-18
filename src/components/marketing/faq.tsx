import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "What areas do you serve?",
    answer: "We serve the greater Denver metro area, including Boulder, Aurora, and surrounding counties.",
  },
  {
    question: "Are you licensed and insured?",
    answer: "Yes. Ubices Construction is fully licensed, bonded, and insured for residential and commercial work in Colorado.",
  },
  {
    question: "How long does a typical remodel take?",
    answer: "Most single-room remodels take 3-6 weeks; whole-home renovations typically run 3-6 months depending on scope.",
  },
  {
    question: "Do you provide free estimates?",
    answer: "Yes, initial consultations and estimates are free. Submit a quote request and a project manager will follow up within one business day.",
  },
  {
    question: "Can I finance my project?",
    answer: "We work with several financing partners and can walk you through options during your estimate consultation.",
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
