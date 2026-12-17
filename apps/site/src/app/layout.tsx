import "./globals.css";
import type { Viewport } from "next";
import type { ReactNode } from "react";
import { leagueId, season, usageCode } from "@/lib/config";
import { publishedTeams } from "@/lib/data/live-names-data";
import { paintOf } from "@cpc/design/lib/theme";
import { UsageScript } from "@cpc/design/shell/usage-script";
import { fontVariables } from "./fonts/fonts";
import { LiveNamesPart } from "./live-names-part";
import { SITE_VIEWPORT } from "./viewport";

export const viewport: Viewport = SITE_VIEWPORT;

export default function RootLayout({ children }: { children: ReactNode }) {
  const paint = paintOf();
  return (
    // WARNING: React warns on a hydration mismatch, because the boot script removes the dark class before hydrate, so keep suppressHydrationWarning.
    <html
      lang="en"
      className={[paint.rootClass, fontVariables].filter(Boolean).join(" ")}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: paint.bootScript }} />
        <UsageScript code={usageCode} />
      </head>
      <body>
        {
          // WARNING: Older browsers ignore the (scripting: none) query, so this noscript style shows each reveal box when scripts are off.
        }
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        {children}
        <LiveNamesPart leagueId={leagueId} teams={publishedTeams(season)} />
      </body>
    </html>
  );
}
