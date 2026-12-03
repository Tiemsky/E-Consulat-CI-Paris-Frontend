import { ExpressPageTitle, ExpressShell } from "@/components/express/express-shell";

export function JourneyShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <ExpressShell>
      <ExpressPageTitle title={title} subtitle={subtitle} />
      {children}
    </ExpressShell>
  );
}
