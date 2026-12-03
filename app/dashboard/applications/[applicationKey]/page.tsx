import { ApplicationJourney } from "@/components/applications/application-journey";
export default async function ApplicationPage({ params }: { params: Promise<{ applicationKey: string }> }) {
  const { applicationKey } = await params;
  return <ApplicationJourney applicationKey={applicationKey} />;
}
