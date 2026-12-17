import { UsersIcon } from "lucide-react";
import { currentManagersHref } from "@/lib/data/manager-data";
import { HomeTile } from "@/app/home-tile";

export function HomeTool() {
  const managersHref = currentManagersHref();
  if (!managersHref) return null;
  return (
    <HomeTile
      href={managersHref}
      icon={UsersIcon}
      name="Managers"
      line="One page per team: grade, odds, moves, and performers."
    />
  );
}
