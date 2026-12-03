import { ServiceCatalog } from "@/components/applications/service-catalog";

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ selection?: string[] }>;
}) {
  const { selection = [] } = await params;
  return <ServiceCatalog key={selection.join("/")} selection={selection} />;
}
