import type { ComponentProps } from "react";
import { cn } from "@cpc/design/lib/utils";
import { PhotoFrame } from "@cpc/design/parts/photo-frame";

export function ReportPhoto({ className, ...props }: ComponentProps<typeof PhotoFrame>) {
  return <PhotoFrame {...props} className={cn("rounded-report", className)} />;
}
