import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/learn/Shell";
import { currentSemester } from "@/lib/campus";
import { getBranch } from "@/lib/curriculum";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Learn · Paropkar",
  description: "Syllabus, notes and PYQs for every semester, by branch.",
};

export default function LearnPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <OwnSemester />
    </Suspense>
  );
}

// Opens on the student's own semester. Everyone else gets all semesters,
// starting with ECE because it's the only branch with all eight so far.
async function OwnSemester(): Promise<never> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/learn/ece");

  const { data: profile } = await supabase.from("profiles").select("branch, batch_year").eq("id", userId).maybeSingle();
  const branch = profile && getBranch(profile.branch);
  if (!branch) redirect("/learn/ece");

  const sem = currentSemester(profile.batch_year);
  redirect(branch.semesters.some((s) => s.n === sem) ? `/learn/${branch.id}/${sem}` : `/learn/${branch.id}`);
}
