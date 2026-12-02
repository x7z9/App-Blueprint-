import type { Metadata } from "next";

import { StaticHistoryNotice } from "@/components/static-history-notice";

/**
 * Static-build variant of the history page.
 *
 * A CDN build has no database, so there is genuinely no history to show.
 * Prerendering an honest explanation is better than rendering an empty list
 * that implies nothing has been generated.
 */
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Recent blueprints",
  description: "How history and sharing work on the hosted edition.",
};

export default function RecentPage() {
  return <StaticHistoryNotice />;
}
