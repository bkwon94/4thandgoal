import type { Metadata } from "next";
import { driftScene } from "@cpc/design/parts/drift-scene";
import { Hero } from "@cpc/design/parts/hero";
import type { HeroScene } from "@cpc/design/parts/scene-math";
import { Rise } from "@cpc/design/parts/rise";
import { TopBand } from "@cpc/design/shell/top-band";
import { pageTitle, shellProps } from "@/app/shell-props";

export const metadata: Metadata = {
  title: pageTitle(undefined, "Page Not Found"),
};

const BUTTON =
  "press inline-flex min-h-touch items-center justify-center rounded-pill px-sp-6 text-body font-bold no-underline";

export function NotFoundHero({ scene }: { scene?: HeroScene }) {
  const shell = shellProps();
  const latest = shell.menu.weeks[0];
  return (
    <Hero
      label="Page not found"
      title="Page not found"
      scene={scene}
      meta="This page does not exist. The link may be old, or the week is not out yet."
      feature={
        <Rise step={1}>
          <div
            aria-hidden="true"
            className="text-hero tracking-grade w-fit font-mono leading-none font-bold"
          >
            404
          </div>
        </Rise>
      }
      action={
        <Rise step={2} className="gap-sp-3 flex flex-wrap">
          {latest !== undefined && (
            <a href={latest.href} className={`${BUTTON} bg-accent text-on-dark`}>
              Go to Week {latest.number}
            </a>
          )}
          <a
            href={shell.brand.home}
            className={`${BUTTON} border-rule-dark bg-chip-dark text-on-dark border`}
          >
            Go Home
          </a>
        </Rise>
      }
    />
  );
}

export default function NotFound() {
  return (
    <>
      <TopBand {...shellProps()} />
      <main className="max-w-page px-gutter py-sp-6 mx-auto w-full">
        <NotFoundHero scene={driftScene} />
      </main>
    </>
  );
}
