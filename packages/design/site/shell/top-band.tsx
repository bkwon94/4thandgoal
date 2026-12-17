import type { ReactNode } from "react";
import { MenuSheet } from "./menu-sheet";
import { currentHref, type Brand, type SiteMenu } from "./nav";
import { PillBar } from "./pill-bar";
import { ThemeButton } from "./theme-button";

type TopBandProps = {
  title: string;
  brand: Brand;
  menu: SiteMenu;
  pageHref?: string;
  children?: ReactNode;
  actions?: ReactNode;
  menuFoot?: ReactNode;
  strip?: ReactNode;
};

export function TopBand({
  title,
  brand,
  menu,
  pageHref,
  children,
  actions,
  menuFoot,
  strip,
}: TopBandProps) {
  const current = currentHref(menu.items, menu.weeks, pageHref);
  return (
    <>
      <header className="border-rule bg-page text-ink sticky top-0 z-40 border-b">
        <div className="max-w-band gap-x-sp-3 px-gutter py-sp-2 mx-auto flex items-center">
          <a
            href={brand.home}
            className="min-h-touch min-w-touch gap-sp-3 flex shrink-999 items-center text-inherit no-underline"
          >
            {brand.logo !== null && (
              <img
                src={brand.logo}
                alt=""
                width={30}
                height={30}
                className="size-logo flex-none rounded-full"
              />
            )}
            <span
              translate="no"
              className={`text-meta truncate leading-tight font-bold tracking-wide uppercase ${brand.logo !== null ? "max-rail:sr-only" : ""}`}
            >
              {title}
            </span>
          </a>
          <PillBar
            items={menu.items}
            current={current}
            className="min-w-0 flex-auto justify-center"
          />
          <div className="gap-sp-2 ml-auto flex flex-none items-center">
            {actions}
            <ThemeButton className="[@media(scripting:none)]:hidden" />
            <MenuSheet
              items={menu.items}
              weeks={menu.weeks}
              seasons={menu.seasons}
              current={current}
              pageHref={pageHref}
              foot={menuFoot}
            />
          </div>
        </div>
        {strip}
      </header>
      {children && <div className="max-w-page px-gutter pt-sp-5 mx-auto">{children}</div>}
    </>
  );
}
