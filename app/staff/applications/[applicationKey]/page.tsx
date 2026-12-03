import { ApplicationReview } from "@/components/staff/application-review";

export default async function StaffApplicationPage({ params }: { params: Promise<{ applicationKey: string }> }) {
  const { applicationKey } = await params;
  return <ApplicationReview applicationKey={applicationKey} />;
}
