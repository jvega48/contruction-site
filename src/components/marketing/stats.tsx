const stats = [
  { value: "18+", label: "Years in Business" },
  { value: "450+", label: "Projects Completed" },
  { value: "98%", label: "On-Time Delivery" },
  { value: "60+", label: "Skilled Trade Professionals" },
];

export function Stats() {
  return (
    <section className="border-y bg-muted/40 py-12">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
        {stats.map((stat) => (
          <div key={stat.label} className="text-center">
            <p className="text-3xl font-bold text-primary sm:text-4xl">{stat.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
