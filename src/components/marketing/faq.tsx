import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "Can you help with my project?",
    answer: "Tell us what you're planning, including the type of work, the location and your timing, and we'll let you know how we can help.",
  },
  {
    question: "Do you work in my area?",
    answer: "Our mailing address is in Anaheim, California. Include your project location when you contact us and we'll confirm.",
  },
  {
    question: "How do I request a quote?",
    answer: "Call 714-659-7600 or email info@jlrrconstruction.com with as much detail about your project as you can.",
  },
]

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
