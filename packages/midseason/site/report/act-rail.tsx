import type { Act } from "../schema/midseason-types";

const UNDER_THE_BAND = "top-band-height";

export function ActRail({ acts }: { acts: Pick<Act, "key" | "title">[] }) {
  return (
    <nav
      aria-label="Chapters"
      className={`border-rule bg-page sticky z-30 border-b ${UNDER_THE_BAND}`}
    >
      <ul className="max-w-page gap-sp-1 px-gutter tablet:px-0 m-0 mx-auto flex list-none py-0">
        {acts.map((act) => (
          <li key={act.key} className="flex-1">
            <a
              href={`#${act.key}`}
              className="min-h-touch px-sp-1 py-sp-1 text-meta tracking-caps text-ink-2 hover-fine:text-accent-ink flex h-full items-center justify-center text-center font-mono leading-tight font-bold uppercase no-underline"
            >
              {act.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
