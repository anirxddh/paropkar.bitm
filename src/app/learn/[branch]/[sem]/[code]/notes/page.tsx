import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton, ResourceList } from "@/components/learn/ResourceList";
import { resolveSubject } from "@/lib/subject";

type Props = PageProps<"/learn/[branch]/[sem]/[code]/notes">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code, title } = resolveSubject(await params);
  return { title: `${title} (${code}) notes · Paropkar` };
}

export default function NotesPage({ params }: Props) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Props["params"] }) {
  const { code, title, base } = resolveSubject(await params);
  return <ResourceList code={code} title={title} kind="notes" base={base} />;
}
