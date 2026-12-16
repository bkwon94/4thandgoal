import { usageScriptUrl } from "../lib/usage";

export function UsageScript({ code }: { code: string | null }) {
  const url = usageScriptUrl(code);
  return url ? <script async data-goatcounter={url} src="https://gc.zgo.at/count.js" /> : null;
}
