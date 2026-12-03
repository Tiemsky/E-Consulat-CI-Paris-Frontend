import { StaffShell } from "@/components/staff/staff-shell";

export default function StaffLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <StaffShell>{children}</StaffShell>;
}
