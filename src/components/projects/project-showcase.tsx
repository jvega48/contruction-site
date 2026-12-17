import Link from "next/link";
import { ArrowLeft, CalendarCheck, MapPin } from "lucide-react";
import { formatCompletion, type PublicProject } from "@/lib/projects/service";
import { PHOTO_CATEGORY_LABEL, type PhotoCategoryValue } from "@/lib/projects/photo-categories";

type ShowPhoto = PublicProject["photos"][number];

const LABEL_STYLE: Record<PhotoCategoryValue, string> = {
  BEFORE: "bg-amber-500 text-white",
  AFTER: "bg-emerald-600 text-white",
  DURING: "bg-sky-600 text-white",
  OTHER: "bg-slate-700 text-white",
};

function PhotoLabel({ category }: { category: PhotoCategoryValue }) {
  return (
    <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide shadow ${LABEL_STYLE[category]}`}>
      {PHOTO_CATEGORY_LABEL[category]}
    </span>
  );
}

function Figure({ ph, photoUrl, alt, labelled = true }: { ph: ShowPhoto; photoUrl: (id: string) => string; alt: string; labelled?: boolean }) {
  return (
    <figure className="h-full overflow-hidden rounded-xl border bg-card" data-category={ph.category}>
      <a href={photoUrl(ph.id)} target="_blank" rel="noreferrer" className="relative block aspect-[4/3] bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- served by our own private-storage route */}
        <img src={photoUrl(ph.id)} alt={ph.caption ?? alt} loading="lazy" className="h-full w-full object-cover" />
        {labelled && <PhotoLabel category={ph.category} />}
      </a>
      {(ph.caption || ph.description) && (
        <figcaption className="p-3 text-sm">
          {ph.caption && <span className="font-medium">{ph.caption}</span>}
          {ph.description && <span className="block text-muted-foreground">{ph.description}</span>}
        </figcaption>
      )}
    </figure>
  );
}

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
  const [cover] = project.photos;
  // Photos keep their staff-chosen order within each label. Before/After/During
  // sections show every photo with that label (the cover too, so pairs stay
  // complete); the general section leaves out the cover shown above.
  const ordered = project.photos;
  const before = ordered.filter((p) => p.category === "BEFORE");
  const after = ordered.filter((p) => p.category === "AFTER");
  const during = ordered.filter((p) => p.category === "DURING");
  const other = ordered.filter((p) => p.category === "OTHER" && p.id !== cover?.id);
  const pairs = Array.from({ length: Math.max(before.length, after.length) }, (_, i) => [before[i], after[i]] as const);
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
          <a href={photoUrl(cover.id)} target="_blank" rel="noreferrer" className="relative block">
            {/* eslint-disable-next-line @next/next/no-img-element -- served by our own private-storage route */}
            <img src={photoUrl(cover.id)} alt={cover.caption ?? project.name} className="max-h-[70vh] w-full object-contain" />
            {cover.category !== "OTHER" && <PhotoLabel category={cover.category} />}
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

      {pairs.length > 0 && (
        <section className="mt-12" aria-labelledby="before-after" data-testid="before-after">
          <h2 id="before-after" className="text-xl font-semibold">
            {before.length && after.length ? "Before & After" : before.length ? "Before" : "After"}
          </h2>
          {before.length && after.length ? (
            // Side by side: each row pairs the n-th Before photo with the n-th After photo.
            <div className="mt-4 space-y-6">
              {pairs.map(([b, a], i) => (
                <div key={b?.id ?? a?.id ?? i} className="grid gap-4 sm:grid-cols-2">
                  {b ? <Figure ph={b} photoUrl={photoUrl} alt={`${project.name}, before`} /> : <div className="hidden sm:block" aria-hidden />}
                  {a ? <Figure ph={a} photoUrl={photoUrl} alt={`${project.name}, after`} /> : <div className="hidden sm:block" aria-hidden />}
                </div>
              ))}
            </div>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...before, ...after].map((ph) => (
                <li key={ph.id}>
                  <Figure ph={ph} photoUrl={photoUrl} alt={`${project.name}, ${PHOTO_CATEGORY_LABEL[ph.category].toLowerCase()}`} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {during.length > 0 && (
        <section className="mt-12" aria-labelledby="during" data-testid="during">
          <h2 id="during" className="text-xl font-semibold">During construction</h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {during.map((ph) => (
              <li key={ph.id}>
                <Figure ph={ph} photoUrl={photoUrl} alt={`${project.name}, during construction`} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {other.length > 0 && (
        <section className="mt-12" data-testid="other-photos">
          <h2 className="text-xl font-semibold">{pairs.length || during.length ? "More photos" : "Photos"}</h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {other.map((ph) => (
              <li key={ph.id}>
                <Figure ph={ph} photoUrl={photoUrl} alt={`${project.name} photo`} labelled={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
