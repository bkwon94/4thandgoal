import { ArrowLeftRightIcon } from "lucide-react";
import { TeamsPrefetch } from "@cpc/analyzer/form/teams-prefetch";
import { HomeTile } from "@/app/home-tile";
import { apiTarget } from "@/lib/config";
import { analyzeHref } from "@/lib/routes";

export function HomeTool() {
  return (
    <>
      <TeamsPrefetch target={apiTarget} />
      <HomeTile
        href={analyzeHref()}
        icon={ArrowLeftRightIcon}
        name="Trade Analyzer"
        line="Grade a trade offer before you send it."
      />
    </>
  );
}
