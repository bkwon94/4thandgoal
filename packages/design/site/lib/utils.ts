import { createCn } from "cn/config";

export const cn = createCn({
  extend: {
    theme: {
      spacing: [
        "sp-0",
        "sp-1",
        "sp-2",
        "sp-3",
        "sp-4",
        "sp-5",
        "sp-6",
        "gutter",
        "award",
        "logo",
        "divider",
        "avatar",
        "touch",
        "headshot",
        "chevron",
        "val-col",
        "standings-rank",
        "rankings-col",
      ],
      color: ["move-up", "move-down"],
      breakpoint: ["page"],
      radius: ["hero", "card", "tile", "pill", "report"],
    },
    classGroups: {
      "font-size": [
        { text: ["label", "meta", "row", "body", "lead", "stat", "score", "headline", "hero"] },
      ],
    },
  },
});
