import { Hero } from "@cpc/design/parts/hero";
import { stableId } from "@cpc/design/lib/stable-id";

const NUMERALS = ["I", "II", "III"];

export function ActTitle({
  index,
  title,
  headingId,
}: {
  index: number;
  title: string;
  headingId: string;
}) {
  const number = `Act ${NUMERALS[index] ?? index + 1}`;
  return (
    <Hero
      label={`${number}: ${title}`}
      className="rounded-report py-sp-6 tablet:min-h-[12rem]"
      eyebrow={number}
      title={
        <span id={headingId} {...stableId("heading", title)}>
          {title}
        </span>
      }
      level={2}
    />
  );
}
