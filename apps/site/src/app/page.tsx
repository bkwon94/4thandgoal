import type { Metadata } from "next";
import { clientValues } from "@/generated/client-values";
import { homeTakeover as HomeTakeover } from "@/generated/registry";
import { pageTitle } from "@/app/shell-props";
import FrontDoorPage from "@/app/front-door/door-page";
import FrontPage from "@/app/front-page";

export const metadata: Metadata = {
  title: pageTitle(),
};

export default function HomePage() {
  if (HomeTakeover) return <HomeTakeover />;
  return clientValues.frontDoor ? <FrontDoorPage /> : <FrontPage />;
}
