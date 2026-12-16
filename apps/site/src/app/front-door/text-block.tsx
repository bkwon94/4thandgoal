import { Fragment, type ReactNode } from "react";

export type TextRun = { mark: "plain" | "bold" | "italic"; text: string };

export type TextPart =
  | { kind: "paragraph"; runs: TextRun[] }
  | { kind: "bullets"; items: TextRun[][] }
  | { kind: "numbers"; start: number; items: TextRun[][] };

const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBER = /^\s*(\d+)[.)]\s+(.*)$/;
const INLINE =
  /\*\*(?=\S)(.+?)(?<=\S)\*\*|__(?=\S)(.+?)(?<=\S)__|\*(?=\S)(.+?)(?<=\S)\*|(?<!\w)_(?=\S)(.+?)(?<=\S)_(?!\w)/g;

function runsOf(line: string): TextRun[] {
  const runs: TextRun[] = [];
  let at = 0;
  for (const match of line.matchAll(INLINE)) {
    if (match.index > at) runs.push({ mark: "plain", text: line.slice(at, match.index) });
    const bold = match[1] ?? match[2];
    runs.push(
      bold !== undefined
        ? { mark: "bold", text: bold }
        : { mark: "italic", text: (match[3] ?? match[4])! },
    );
    at = match.index + match[0].length;
  }
  if (at < line.length) runs.push({ mark: "plain", text: line.slice(at) });
  return runs;
}

export function textParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let lines: string[] = [];
  const endParagraph = () => {
    if (lines.length > 0) parts.push({ kind: "paragraph", runs: runsOf(lines.join(" ")) });
    lines = [];
  };
  for (const line of text.split("\n")) {
    const bullet = BULLET.exec(line);
    const number = bullet ? null : NUMBER.exec(line);
    if (bullet || number) endParagraph();
    const last = parts.at(-1);
    if (bullet) {
      if (last?.kind === "bullets") last.items.push(runsOf(bullet[1]));
      else parts.push({ kind: "bullets", items: [runsOf(bullet[1])] });
    } else if (number) {
      if (last?.kind === "numbers") last.items.push(runsOf(number[2]));
      else parts.push({ kind: "numbers", start: Number(number[1]), items: [runsOf(number[2])] });
    } else if (line.trim() === "") {
      endParagraph();
      parts.push({ kind: "paragraph", runs: [] });
    } else {
      lines.push(line.trim());
    }
  }
  endParagraph();
  return parts.filter((part) => part.kind !== "paragraph" || part.runs.length > 0);
}

const tokensOf = (text: string) => text.match(/^\s+|\S+\s*/g) ?? [];

export function textWords(text: string): number {
  return textParts(text)
    .flatMap((part) => (part.kind === "paragraph" ? [part.runs] : part.items))
    .flat()
    .reduce((count, run) => count + tokensOf(run.text).filter((token) => token.trim()).length, 0);
}

export function TextBlock({
  text,
  className = "",
  word,
}: {
  text: string;
  className?: string;
  word?: (word: string, index: number) => ReactNode;
}) {
  let index = 0;
  const show = (run: TextRun, key: number) => {
    const body = word
      ? tokensOf(run.text).map((token, at) =>
          token.trim() ? <Fragment key={at}>{word(token, index++)}</Fragment> : token,
        )
      : run.text;
    if (run.mark === "bold")
      return (
        <strong key={key} className="text-ink font-semibold">
          {body}
        </strong>
      );
    if (run.mark === "italic") return <em key={key}>{body}</em>;
    return <span key={key}>{body}</span>;
  };
  const line = (runs: TextRun[]) => runs.map(show);
  return (
    <div
      data-text-block=""
      className={`gap-sp-3 text-body leading-body flex flex-col ${className}`}
    >
      {textParts(text).map((part, key) => {
        if (part.kind === "paragraph")
          return (
            <p key={key} className="m-0">
              {line(part.runs)}
            </p>
          );
        const items = part.items.map((runs, at) => (
          <li key={at} className="pl-sp-1">
            {line(runs)}
          </li>
        ));
        return part.kind === "bullets" ? (
          <ul key={key} className="gap-sp-1 pl-sp-5 marker:text-mute m-0 flex list-disc flex-col">
            {items}
          </ul>
        ) : (
          <ol
            key={key}
            start={part.start === 1 ? undefined : part.start}
            className="gap-sp-1 pl-sp-5 marker:text-mute m-0 flex list-decimal flex-col marker:tabular-nums"
          >
            {items}
          </ol>
        );
      })}
    </div>
  );
}
