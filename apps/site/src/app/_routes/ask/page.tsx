import type { Metadata } from "next";
import { pageTitle } from "@/app/shell-props";
import { homeHref } from "@/lib/routes";
import FrontDoorPage from "@/app/front-door/door-page";

export const metadata: Metadata = {
  title: pageTitle(),
  robots: { index: false },
};

export default function AskPage() {
  return <FrontDoorPage pageHref={homeHref()} />;
}
