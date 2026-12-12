import { AppShell } from "@/components/AppShell";
import { Dashboard } from "@/components/Dashboard";

export default function Home() {
  return (
    <AppShell active="tasks">
      <Dashboard />
    </AppShell>
  );
}
