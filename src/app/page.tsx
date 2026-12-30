import { AuthScreen } from "@/components/AuthScreen";
import { RoadmapApp } from "@/components/RoadmapApp";
import { getCurrentUserEmail } from "@/lib/auth";
import { computeAnalytics } from "@/lib/challenge";
import { getStorageMode, readState } from "@/lib/db";
import { isSmtpConfigured } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const userEmail = await getCurrentUserEmail();
  if (!userEmail) {
    return <AuthScreen />;
  }

  const state = await readState(userEmail);
  const analytics = computeAnalytics(state);

  return (
    <RoadmapApp
      userEmail={userEmail}
      initialState={state}
      initialAnalytics={analytics}
      storageMode={getStorageMode()}
      smtpConfigured={isSmtpConfigured()}
    />
  );
}
