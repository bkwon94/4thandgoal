import { whatIfAnswerSchema } from "../schema/what-if";
import type { SetResult, WhatIfAnswer } from "../schema/sim-types";

export type WhatIfTarget = { url: string; client: string; season: number };

export type WhatIfAsk = { you: number; set: SetResult[] };

export type WhatIfApi = (ask: WhatIfAsk, signal: AbortSignal) => Promise<WhatIfAnswer>;

export class WhatIfError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "WhatIfError";
    this.status = status;
  }
}

async function detailOf(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body?.detail === "string") return body.detail;
  } catch {}
  return response.statusText || `Request failed with status ${response.status}`;
}

export function whatIfApi(target: WhatIfTarget): WhatIfApi {
  const url = `${target.url}/clients/${encodeURIComponent(target.client)}/sim/what-if`;
  return async (ask, signal) => {
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...ask, season: target.season }),
        signal,
      });
    } catch (error) {
      if (signal.aborted) throw error;
      throw new WhatIfError(0, "The API sent no answer.");
    }
    if (!response.ok) throw new WhatIfError(response.status, await detailOf(response));
    const parsed = whatIfAnswerSchema.safeParse(await response.json());
    if (!parsed.success) throw new WhatIfError(502, "The API sent an answer the site cannot read.");
    return parsed.data;
  };
}
