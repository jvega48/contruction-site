import Link from "next/link";
import { ArrowLeft, CalendarCheck, MapPin } from "lucide-react";
import { type PublicProject } from "@/lib/projects/service";
import { type PhotoCategoryValue } from "@/lib/projects/photo-categories";
import { bi, categoryText, completionText, PHOTO_LABEL, projectText, UI, type Bi } from "@/lib/projects/i18n";
import { LanguageToggle, LocalizedImg, LocalizedParagraphs, T } from "@/components/projects/language";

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
      <T text={PHOTO_LABEL[category]} />
    </span>
  );
}

/** Alt text for a photo: its caption if staff wrote one, otherwise "<project name>, <label>". */
function altFor(ph: ShowPhoto, name: Bi, label: Bi | null): Bi {
  if (ph.caption) return bi(ph.caption);
  if (!label) return name;
  return { en: `${name.en}, ${label.en.toLowerCase()}`, es: `${name.es}, ${label.es.toLowerCase()}` };
}

function Figure({ ph, photoUrl, alt, labelled = true }: { ph: ShowPhoto; photoUrl: (id: string) => string; alt: Bi; labelled?: boolean }) {
  return (
    <figure className="h-full overflow-hidden rounded-xl border bg-card" data-category={ph.category}>
      <a href={photoUrl(ph.id)} target="_blank" rel="noreferrer" className="relative block aspect-[4/3] bg-muted">
        <LocalizedImg src={photoUrl(ph.id)} alt={alt} loading="lazy" className="h-full w-full object-cover" />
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
 * only (see publicProjectSelect). Text follows the visitor's language
 * (English by default; Spanish where a current translation exists).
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
  const text = projectText(project);
  const completed = completionText(project.completionDate);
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
  // Scope and materials have no Spanish yet; they show in English in both languages.
  const scope = lines(project.scopeOfWork);
  const materials = lines(project.materialsUsed);

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> <T text={UI.allProjects} />
        </Link>
        <LanguageToggle />
      </div>

      <header className="mt-6">
        {project.category && (
          <span className="rounded-full bg-secondary/15 px-3 py-1 text-xs font-semibold text-secondary">
            <T text={categoryText(project.category)} />
          </span>
        )}
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          <T text={text.name} />
        </h1>
        {(project.location || completed) && (
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {project.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden /> {project.location}
              </span>
            )}
            {completed && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="size-4" aria-hidden /> <T text={completed} />
              </span>
            )}
          </p>
        )}
        {text.summary && (
          <p className="mt-5 max-w-3xl text-lg text-muted-foreground">
            <T text={text.summary} />
          </p>
        )}
      </header>

      {cover && (
        <figure className="mt-8 overflow-hidden rounded-2xl border bg-muted">
          <a href={photoUrl(cover.id)} target="_blank" rel="noreferrer" className="relative block">
            <LocalizedImg src={photoUrl(cover.id)} alt={altFor(cover, text.name, null)} className="max-h-[70vh] w-full object-contain" />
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
        <div className="space-y-4 leading-relaxed">{text.description && <LocalizedParagraphs text={text.description} />}</div>
        {(scope.length > 0 || materials.length > 0) && (
          <aside className="space-y-6 rounded-xl border bg-muted/30 p-5 text-sm">
            {scope.length > 0 && (
              <div>
                <h2 className="font-semibold">
                  <T text={UI.scope} />
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground" lang="en">
                  {scope.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
            {materials.length > 0 && (
              <div>
                <h2 className="font-semibold">
                  <T text={UI.materials} />
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground" lang="en">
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
            <T text={before.length && after.length ? UI.beforeAfter : before.length ? UI.before : UI.after} />
          </h2>
          {before.length && after.length ? (
            // Side by side: each row pairs the n-th Before photo with the n-th After photo.
            <div className="mt-4 space-y-6">
              {pairs.map(([b, a], i) => (
                <div key={b?.id ?? a?.id ?? i} className="grid gap-4 sm:grid-cols-2">
                  {b ? <Figure ph={b} photoUrl={photoUrl} alt={altFor(b, text.name, UI.before)} /> : <div className="hidden sm:block" aria-hidden />}
                  {a ? <Figure ph={a} photoUrl={photoUrl} alt={altFor(a, text.name, UI.after)} /> : <div className="hidden sm:block" aria-hidden />}
                </div>
              ))}
            </div>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...before, ...after].map((ph) => (
                <li key={ph.id}>
                  <Figure ph={ph} photoUrl={photoUrl} alt={altFor(ph, text.name, PHOTO_LABEL[ph.category])} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {during.length > 0 && (
        <section className="mt-12" aria-labelledby="during" data-testid="during">
          <h2 id="during" className="text-xl font-semibold">
            <T text={UI.during} />
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {during.map((ph) => (
              <li key={ph.id}>
                <Figure ph={ph} photoUrl={photoUrl} alt={altFor(ph, text.name, UI.during)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {other.length > 0 && (
        <section className="mt-12" data-testid="other-photos">
          <h2 className="text-xl font-semibold">
            <T text={pairs.length || during.length ? UI.morePhotos : UI.photos} />
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {other.map((ph) => (
              <li key={ph.id}>
                <Figure ph={ph} photoUrl={photoUrl} alt={altFor(ph, text.name, null)} labelled={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
