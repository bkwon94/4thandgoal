import type { Metadata } from "next";
import { clientValues } from "@/generated/client-values";
import { homeOverlays } from "@/generated/registry";
import { pageTitle } from "@/app/shell-props";
import FrontDoorPage from "@/app/front-door/door-page";
import FrontPage from "@/app/front-page";

export const metadata: Metadata = {
  title: pageTitle(),
};

export default function HomePage() {
  return (
    <>
      {clientValues.frontDoor ? <FrontDoorPage /> : <FrontPage />}
      {homeOverlays.map((Overlay, index) => (
        <Overlay key={index} />
      ))}
    </>
  );
}
