import { RoadmapApp } from "@/components/RoadmapApp";
import { computeAnalytics } from "@/lib/challenge";
import { getStorageMode, readState } from "@/lib/db";
import { isSmtpConfigured } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const state = await readState();
  const analytics = computeAnalytics(state);

  return (
    <RoadmapApp
      initialState={state}
      initialAnalytics={analytics}
      storageMode={getStorageMode()}
      smtpConfigured={isSmtpConfigured()}
    />
  );
}
