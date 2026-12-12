/** The visible text of one page, as the extractor of properties/spec.ts reads it. */
export type PageText = {
  url: string;
  title: string;
  texts: string[];
  headings: string[];
};

const BLANK_VALUE = /\b(undefined|NaN|null)\b/;

export const blankValueTexts = (page: PageText): string[] =>
  page.texts.filter((text) => BLANK_VALUE.test(text));

const INTERNAL_NAME = /\b(rival|rivals|rivalry|jev|advisor|finder|front door)\b/i;

export const internalNameTexts = (page: PageText): string[] =>
  page.texts.filter((text) => INTERNAL_NAME.test(text));

const MINUS = String.fromCharCode(0x2212);
const NEGATIVE_RECORD_OR_PERCENT = new RegExp(
  `(^|[^\\w.\\-${MINUS}+])[-${MINUS}]\\d+(?:\\.\\d+)?(?:\\s?%|-\\d|\\s(?:wins?|loss(?:es)?|ties?)\\b)`,
  "i",
);
const PERCENT = /(\d+(?:\.\d+)?)\s?%/g;

export const outOfRangeRecordOrPercentTexts = (page: PageText): string[] =>
  page.texts.filter(
    (text) =>
      NEGATIVE_RECORD_OR_PERCENT.test(text) ||
      [...text.matchAll(PERCENT)].some(([, value]) => Number(value) > 100),
  );

export const pathOf = (url: string): string =>
  url.replace(/^[a-z]+:\/\/[^/]+/, "").replace(/[?#].*$/, "") || "/";

export const showsOneHeading = (page: PageText): boolean =>
  pathOf(page.url) === "/" || (page.headings.length === 1 && page.headings[0]!.trim() !== "");

const WEEK_PATH = /^\/\d{4}\/week-(\d+)\/?$/;

export const titleMatchesWeek = (page: PageText): boolean => {
  const week = pathOf(page.url).match(WEEK_PATH)?.[1];
  return week === undefined || new RegExp(`\\bWeek ${Number(week)}\\b`).test(page.title);
};

const RAW_ERROR =
  /\b[A-Z]\w*(?:Error|Exception):|Traceback|\{"detail"|Internal Server Error|Service Unavailable|Failed to fetch|NetworkError|\b(?:HTTP|status) [45]\d\d\b|^\s*at \S+ \(?\S+:\d+:\d+\)?|^\s*File ".+", line \d+/;

export const rawErrorTexts = (page: PageText): string[] =>
  page.texts.filter((text) => RAW_ERROR.test(text));
