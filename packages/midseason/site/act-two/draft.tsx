import { oneDecimal } from "@cpc/design/format/format";
import { ReportCard } from "../report/report-card";
import { ReportChapter } from "../report/report-chapter";
import { WordTag, type TagTone } from "../report/word-tag";
import type { DraftChapter, DraftRow, Letdown } from "../schema/midseason-types";

type DraftType = DraftChapter["facts"]["draft_type"];

const costText = (row: DraftRow, type: DraftType) =>
  type === "auction" ? `$${row.cost}` : `Pick ${row.cost}`;

const TAGS: Record<NonNullable<DraftRow["tag"]>, { word: string; tone: TagTone }> = {
  hurt: { word: "Hurt", tone: "mute" },
  "just bad": { word: "Just bad", tone: "accent" },
};

const letdownText = (row: Letdown) =>
  row.last_top_week === null ? "No top 17 wk" : `Last top 17 wk ${row.last_top_week}`;

function Row({ row, type }: { row: DraftRow | Letdown; type: DraftType }) {
  const letdown = "price_rank" in row;
  return (
    <li className="gap-x-sp-3 border-rule py-sp-2 grid grid-cols-[minmax(0,1fr)_auto] items-center border-b last:border-b-0">
      <span className="min-w-0">
        <span className="text-body block leading-tight font-bold">{row.name}</span>
        <span className="text-meta text-ink-2 block leading-tight">
          {row.position} · {row.team} · {costText(row, type)}
        </span>
        {row.tag !== null && (
          <WordTag tone={TAGS[row.tag].tone} className="ml-0">
            {TAGS[row.tag].word}
          </WordTag>
        )}
        {letdown && (
          <WordTag tone="mute" className="ml-0">
            Letdown
          </WordTag>
        )}
      </span>
      <span className="text-right">
        <span className="text-meta text-ink-2 block font-mono tabular-nums">
          {letdown ? `#${row.price_rank} price` : `${row.position}${row.cost_rank} cost`},{" "}
          {row.position}
          {row.points_rank} points
        </span>
        <span className="text-meta text-mute block font-mono tabular-nums">
          {letdown ? letdownText(row) : `${oneDecimal(row.points)} pts`}
        </span>
      </span>
    </li>
  );
}

function List({
  label,
  rows,
  type,
}: {
  label: string;
  rows: (DraftRow | Letdown)[];
  type: DraftType;
}) {
  return (
    <div className="gap-sp-2 flex flex-col">
      <h4 className="text-body m-0 leading-tight font-bold">{label}</h4>
      <ReportCard className="py-sp-1">
        <ol aria-label={label} className="m-0 list-none p-0">
          {rows.map((row) => (
            <Row key={row.player_id} row={row} type={type} />
          ))}
        </ol>
      </ReportCard>
    </div>
  );
}

export function Draft({ chapter }: { chapter: DraftChapter }) {
  const { draft_type: type, steals, busts, letdowns } = chapter.facts;
  return (
    <ReportChapter
      id={chapter.key}
      title={chapter.title}
      note="Cost rank against points rank"
      blurb={chapter.blurb}
    >
      <div className="gap-sp-4 desktop:grid-cols-2 grid">
        <List label="Steals" rows={steals} type={type} />
        <div className="gap-sp-4 flex flex-col">
          <List label="Busts" rows={busts} type={type} />
          {letdowns.length > 0 && <List label="Letdowns" rows={letdowns} type={type} />}
        </div>
      </div>
    </ReportChapter>
  );
}
