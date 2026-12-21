import Link from "next/link";
import { Camera, MapPin } from "lucide-react";
import { publicPhotoUrl, type PublicProject } from "@/lib/projects/service";
import { categoryText, completionText, projectText, UI } from "@/lib/projects/i18n";
import { LocalizedImg, T } from "@/components/projects/language";

/** Gallery card for a published project. Uses public fields only. Text follows the visitor's language. */
export function ProjectCard({ project }: { project: PublicProject }) {
  const cover = project.photos[0];
  const text = projectText(project);
  const completed = completionText(project.completionDate);
  const hasBeforeAfter = project.photos.some((p) => p.category === "BEFORE") && project.photos.some((p) => p.category === "AFTER");
  return (
    <Link
      href={`/portfolio/${project.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {cover ? (
          <LocalizedImg
            src={publicPhotoUrl(cover.id)}
            alt={cover.caption ? { en: cover.caption, es: cover.caption } : text.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/10 to-secondary/15" aria-hidden />
        )}
        {project.photos.length > 1 && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
            <Camera className="size-3" aria-hidden /> {project.photos.length}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {(project.category || hasBeforeAfter) && (
          <div className="flex flex-wrap gap-2">
            {project.category && (
              <span className="w-fit rounded-full bg-secondary/15 px-2.5 py-0.5 text-xs font-semibold text-secondary">
                <T text={categoryText(project.category)} />
              </span>
            )}
            {hasBeforeAfter && (
              <span className="w-fit rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                <T text={UI.beforeAfter} />
              </span>
            )}
          </div>
        )}
        <h3 className="font-semibold group-hover:text-secondary">
          <T text={text.name} />
        </h3>
        {text.summary && (
          <p className="line-clamp-3 text-sm text-muted-foreground">
            <T text={text.summary} />
          </p>
        )}
        {(project.location || completed) && (
          <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-muted-foreground">
            {project.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden /> {project.location}
              </span>
            )}
            {completed && (
              <span>
                <T text={completed} />
              </span>
            )}
          </p>
        )}
      </div>
    </Link>
  );
}
