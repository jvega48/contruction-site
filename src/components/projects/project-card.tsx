import Link from "next/link";
import { Camera, MapPin } from "lucide-react";
import { formatCompletion, publicPhotoUrl, type PublicProject } from "@/lib/projects/service";

/** Gallery card for a published project. Uses public fields only. */
export function ProjectCard({ project }: { project: PublicProject }) {
  const cover = project.photos[0];
  const completed = formatCompletion(project.completionDate);
  const hasBeforeAfter = project.photos.some((p) => p.category === "BEFORE") && project.photos.some((p) => p.category === "AFTER");
  return (
    <Link
      href={`/portfolio/${project.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- served by our own private-storage route
          <img
            src={publicPhotoUrl(cover.id)}
            alt={cover.caption ?? project.name}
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
              <span className="w-fit rounded-full bg-secondary/15 px-2.5 py-0.5 text-xs font-semibold text-secondary">{project.category}</span>
            )}
            {hasBeforeAfter && (
              <span className="w-fit rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">Before &amp; After</span>
            )}
          </div>
        )}
        <h3 className="font-semibold group-hover:text-secondary">{project.name}</h3>
        {project.summary && <p className="line-clamp-3 text-sm text-muted-foreground">{project.summary}</p>}
        {(project.location || completed) && (
          <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-muted-foreground">
            {project.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden /> {project.location}
              </span>
            )}
            {completed && <span>Completed {completed}</span>}
          </p>
        )}
      </div>
    </Link>
  );
}
