import type { Metadata } from "next";
import { Suspense } from "react";
import { ResourceList } from "@/components/learn/ResourceList";
import { resolveSubject } from "@/lib/subject";

export async function generateMetadata({ params }: PageProps<"/learn/[branch]/[sem]/[code]/pyqs">): Promise<Metadata> {
  const { code, title } = resolveSubject(await params);
  return { title: `${title} (${code}) PYQs · Paropkar` };
}

export default function PyqsPage({ params }: PageProps<"/learn/[branch]/[sem]/[code]/pyqs">) {
  return (
    <Suspense fallback={<div aria-hidden className="h-64 animate-pulse rounded-2xl border border-line bg-ink-2" />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: PageProps<"/learn/[branch]/[sem]/[code]/pyqs">["params"] }) {
  const { code, title } = resolveSubject(await params);
  return <ResourceList code={code} title={title} kinds={["pyq"]} />;
}
