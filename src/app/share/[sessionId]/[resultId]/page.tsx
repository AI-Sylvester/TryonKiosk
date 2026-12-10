import { Suspense } from "react";
import { ShareLookClient } from "@/components/kiosk/ShareLookClient";

async function ShareParamsLoader({
  params,
}: {
  params: Promise<{ sessionId: string; resultId: string }>;
}) {
  const { sessionId, resultId } = await params;
  return <ShareLookClient sessionId={sessionId} resultId={resultId} />;
}

export default function SharePage({
  params,
}: {
  params: Promise<{ sessionId: string; resultId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-400">
          Loading shared fitting pass…
        </div>
      }
    >
      <ShareParamsLoader params={params} />
    </Suspense>
  );
}
