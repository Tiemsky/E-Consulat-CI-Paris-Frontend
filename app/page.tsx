import { HomeContent } from "@/components/shared/home-content";
import { fetchPublicFamilies } from "@/lib/public-catalog";

// The catalogue is read from the API at request time (its address comes from the host environment, not the build).
export const dynamic = "force-dynamic";

export default async function Home() {
  const families = await fetchPublicFamilies();
  return <HomeContent families={families} />;
}
