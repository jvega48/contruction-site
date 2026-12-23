import Image from "next/image";
import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";

/** The JLRR logo on a white tile, so it stays readable on dark backgrounds. Decorative: the name is always beside it. */
export function CompanyLogo({ className }: { className?: string }) {
  return (
    <span className={cn("flex h-12 shrink-0 items-center justify-center rounded-md bg-white p-0.5", className)}>
      <Image src={logo} alt="" unoptimized loading="eager" className="h-full w-auto" />
    </span>
  );
}
