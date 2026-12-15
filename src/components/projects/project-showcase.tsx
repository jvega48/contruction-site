import Link from "next/link";
import { ArrowLeft, CalendarCheck, MapPin } from "lucide-react";
import { formatCompletion, type PublicProject } from "@/lib/projects/service";

function lines(text: string | null) {
  return (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

/**
 * The public project page. Used for the live page and for the staff preview,
 * so the preview is exactly what visitors will see. Receives public fields
 * only (see publicProjectSelect).
 */
export function ProjectShowcase({
  project,
  photoUrl,
  backHref = "/portfolio",
}: {
  project: PublicProject;
  photoUrl: (id: string) => string;
  backHref?: string;
}) {
  const completed = formatCompletion(project.completionDate);
  const [cover, ...rest] = project.photos;
  const scope = lines(project.scopeOfWork);
  const materials = lines(project.materialsUsed);
  const paragraphs = (project.description ?? "").split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> All projects
      </Link>

      <header className="mt-6">
        {project.category && (
          <span className="rounded-full bg-secondary/15 px-3 py-1 text-xs font-semibold text-secondary">{project.category}</span>
        )}
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{project.name}</h1>
        {(project.location || completed) && (
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {project.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden /> {project.location}
              </span>
            )}
            {completed && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="size-4" aria-hidden /> Completed {completed}
              </span>
            )}
          </p>
        )}
        {project.summary && <p className="mt-5 max-w-3xl text-lg text-muted-foreground">{project.summary}</p>}
      </header>

      {cover && (
        <figure className="mt-8 overflow-hidden rounded-2xl border bg-muted">
          <a href={photoUrl(cover.id)} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element -- served by our own private-storage route */}
            <img src={photoUrl(cover.id)} alt={cover.caption ?? project.name} className="max-h-[70vh] w-full object-contain" />
          </a>
          {(cover.caption || cover.description) && (
            <figcaption className="border-t bg-card px-4 py-3 text-sm">
              {cover.caption && <span className="font-medium">{cover.caption}</span>}
              {cover.description && <span className="block text-muted-foreground">{cover.description}</span>}
            </figcaption>
          )}
        </figure>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-4 leading-relaxed">
          {paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-line">{p}</p>
          ))}
        </div>
        {(scope.length > 0 || materials.length > 0) && (
          <aside className="space-y-6 rounded-xl border bg-muted/30 p-5 text-sm">
            {scope.length > 0 && (
              <div>
                <h2 className="font-semibold">Scope of work</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                  {scope.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
            {materials.length > 0 && (
              <div>
                <h2 className="font-semibold">Materials and services</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                  {materials.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
          </aside>
        )}
      </div>

      {rest.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold">Photos</h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((ph) => (
              <li key={ph.id}>
                <figure className="overflow-hidden rounded-xl border bg-card">
                  <a href={photoUrl(ph.id)} target="_blank" rel="noreferrer" className="block aspect-[4/3] bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element -- served by our own private-storage route */}
                    <img src={photoUrl(ph.id)} alt={ph.caption ?? `${project.name} photo`} loading="lazy" className="h-full w-full object-cover" />
                  </a>
                  {(ph.caption || ph.description) && (
                    <figcaption className="p-3 text-sm">
                      {ph.caption && <span className="font-medium">{ph.caption}</span>}
                      {ph.description && <span className="block text-muted-foreground">{ph.description}</span>}
                    </figcaption>
                  )}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
