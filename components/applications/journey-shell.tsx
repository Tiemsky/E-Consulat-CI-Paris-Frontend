import { ExpressPageTitle, ExpressShell } from "@/components/express/express-shell";

export function JourneyShell({ title, subtitle, bare = false, children }: { title: string; subtitle?: string; bare?: boolean; children: React.ReactNode }) {
  return (
    <ExpressShell>
      {bare ? null : <ExpressPageTitle title={title} subtitle={subtitle} />}
      {children}
    </ExpressShell>
  );
}
