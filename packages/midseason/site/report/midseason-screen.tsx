import type { ComponentProps, ReactNode } from "react";
import { PageColumn } from "@cpc/design/parts/page-column";
import { TopBand } from "@cpc/design/shell/top-band";
import type { Midseason } from "../schema/midseason-types";
import type { Avatars } from "./chapter-part";
import { ActRail } from "./act-rail";
import { ActSection } from "./act-section";
import { Opener } from "./opener";

type ShellValues = Pick<ComponentProps<typeof TopBand>, "title" | "brand" | "menu">;

const FINALE_ID = "sim";

export function MidseasonScreen({
  report,
  shell,
  pageHref,
  avatars = {},
  children,
}: {
  report: Midseason;
  shell: ShellValues;
  pageHref: string;
  avatars?: Avatars;
  children?: ReactNode;
}) {
  const last = report.acts.length - 1;
  const finale = children ? (
    <div id={FINALE_ID} className="scroll-mt-[calc(var(--spacing-touch)+1px)]">
      {children}
    </div>
  ) : undefined;
  return (
    <>
      <TopBand {...shell} pageHref={pageHref} />
      <div className="bg-page">
        <ActRail acts={report.acts} />
        <PageColumn>
          <div className="gap-sp-6 px-gutter pt-sp-4 pb-sp-6 tablet:px-0 flex flex-col">
            <Opener
              opener={report.opener}
              season={report.season}
              week={report.week}
              finaleHref={finale === undefined ? undefined : `#${FINALE_ID}`}
            />
            {report.acts.map((act, index) => (
              <ActSection
                key={act.key}
                act={act}
                index={index}
                avatars={avatars}
                finale={index === last ? finale : undefined}
              />
            ))}
          </div>
        </PageColumn>
      </div>
    </>
  );
}
