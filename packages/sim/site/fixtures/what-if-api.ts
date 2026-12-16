import winAboveJson from "./what-if-win-above.json";
import lossBelowJson from "./what-if-loss-below.json";
import tryItJson from "./what-if-week-11-try-it.json";
import elevenWinAboveJson from "./what-if-week-11-win-above.json";
import elevenLossBelowJson from "./what-if-week-11-loss-below.json";
import staleWinAboveJson from "./what-if-week-11-week-13-win-above.json";
import { whatIfAnswerSchema } from "../schema/what-if";
import type { WhatIfAnswer } from "../schema/sim-types";
import { WhatIfError, type WhatIfApi, type WhatIfAsk } from "../lib/what-if-api";

export const winAbove = whatIfAnswerSchema.parse(winAboveJson);
export const lossBelow = whatIfAnswerSchema.parse(lossBelowJson);
export const tryIt = whatIfAnswerSchema.parse(tryItJson);
export const elevenWinAbove = whatIfAnswerSchema.parse(elevenWinAboveJson);
export const elevenLossBelow = whatIfAnswerSchema.parse(elevenLossBelowJson);
export const staleWinAbove = whatIfAnswerSchema.parse(staleWinAboveJson);

const ANSWERS: WhatIfAnswer[] = [
  winAbove,
  lossBelow,
  tryIt,
  elevenWinAbove,
  elevenLossBelow,
  staleWinAbove,
];

const keyOf = (ask: WhatIfAsk) => JSON.stringify({ you: ask.you, set: ask.set });

export type FakeWhatIfApi = WhatIfApi & { calls: { ask: WhatIfAsk; signal: AbortSignal }[] };

export function fakeWhatIfApi(): FakeWhatIfApi {
  const calls: FakeWhatIfApi["calls"] = [];
  const api: WhatIfApi = async (ask, signal) => {
    calls.push({ ask, signal });
    await Promise.resolve();
    if (signal.aborted) throw new DOMException("The call was cancelled.", "AbortError");
    const answer = ANSWERS.find((entry) => keyOf(entry) === keyOf(ask));
    if (answer === undefined)
      throw new WhatIfError(422, `The fake has no answer for ${keyOf(ask)}.`);
    return answer;
  };
  return Object.assign(api, { calls });
}
