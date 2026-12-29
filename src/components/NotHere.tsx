import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { AllToolsButton } from "@/components/nav/AllTools";
import { primary } from "@/components/ui/styles";

export function NotHere() {
  return (
    <div className="w-full">
      <h1 className="font-mono text-big font-bold tracking-tight">This page isn’t here</h1>
      <p className="mt-2 text-ink-soft">The link may be old, or the file was taken down.</p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link href="/" className={primary}>
          Go home <ArrowRight size={16} aria-hidden />
        </Link>
        <AllToolsButton />
      </div>
    </div>
  );
}
