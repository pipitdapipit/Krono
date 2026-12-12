import { Suspense } from "react";
import { PlanEditor } from "@/components/PlanEditor";
import { AppShell } from "@/components/AppShell";

async function Editor({ params }: { params: PageProps<"/notes/[id]">["params"] }) {
  const { id } = await params;
  return <PlanEditor key={id} noteId={id} />;
}

export default function NotePlanPage({ params }: PageProps<"/notes/[id]">) {
  return (
    <AppShell active="none">
      <Suspense fallback={<p className="py-6 text-sm text-paper-faint">Memuat...</p>}>
        <Editor params={params} />
      </Suspense>
    </AppShell>
  );
}
