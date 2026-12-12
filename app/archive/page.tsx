import { AppShell } from "@/components/AppShell";
import { NotesBoard } from "@/components/NotesBoard";

export default function ArchivePage() {
  return (
    <AppShell active="archive">
      <NotesBoard />
    </AppShell>
  );
}
