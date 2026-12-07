/**
 * Tests for the Headshot part: the src, the silent and the named headshot, a size in pixels, the lazy load, and the default headshot on an error.
 * Tests for the lookups: the map of the week, the Sleeper CDN URL, and the default headshot at the site root.
 * They read only the attributes of the image, never a class name.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { Headshot } from "./headshot";
import { HEADSHOT_FALLBACK, headshotSrc, sleeperHeadshot } from "./images";

/* The image of the src, which is on the page from the start. */
function renderHeadshot(element: React.ReactElement) {
  const { container } = render(element);
  return container.querySelector("img:not([src$='headshot-default.svg'])") as HTMLImageElement;
}

/* The default headshot, when it is on the page. */
const fallbackImage = () =>
  document.querySelector(`img[src="${HEADSHOT_FALLBACK}"]`) as HTMLImageElement | null;

afterEach(cleanup);

describe("Headshot", () => {
  it("renders the src it gets", () => {
    expect(renderHeadshot(<Headshot src="headshots/4046.png" />).getAttribute("src")).toBe(
      "headshots/4046.png",
    );
  });

  it("is hidden from a screen reader with no name, because the player name sits next to it", () => {
    const img = renderHeadshot(<Headshot src="headshots/4046.png" />);
    expect(img.getAttribute("alt")).toBe("");
    expect(img.closest("[aria-hidden='true']")).toBeTruthy();
  });

  it("carries the name it gets, for a spot with no player name next to it", () => {
    fireEvent.load(renderHeadshot(<Headshot src="headshots/4046.png" name="Josh Allen" />));
    expect(screen.getByRole("img", { name: "Josh Allen" })).toBeTruthy();
  });

  it("sets the width and the height from a size in pixels", () => {
    const img = renderHeadshot(<Headshot src="headshots/4046.png" size={88} />);
    fireEvent.load(img);
    expect(img.style.width).toBe("88px");
    expect(img.style.height).toBe("88px");
  });

  it("sets no inline size for a named size", () => {
    const img = renderHeadshot(<Headshot src="headshots/4046.png" size="avatar" />);
    fireEvent.load(img);
    expect(img.getAttribute("style")).toBeNull();
  });

  it("loads lazy only when asked", () => {
    expect(renderHeadshot(<Headshot src="a.png" lazy />).getAttribute("loading")).toBe("lazy");
    cleanup();
    expect(renderHeadshot(<Headshot src="a.png" />).getAttribute("loading")).toBeNull();
  });

  it("shows the default headshot when the image fails, as a defense id with no CDN image does", () => {
    fireEvent.error(renderHeadshot(<Headshot src="https://cdn.test/DEF.jpg" size={88} />));
    expect(fallbackImage()?.style.width).toBe("88px");
  });

  it("drops the default headshot once the image loads", () => {
    const img = renderHeadshot(<Headshot src="headshots/4046.png" />);
    expect(fallbackImage()).toBeTruthy();
    fireEvent.load(img);
    expect(fallbackImage()).toBeNull();
  });
});

describe("headshotSrc", () => {
  it("reads the map by player id", () => {
    expect(headshotSrc({ "4046": "headshots/4046.png" }, "4046")).toBe("headshots/4046.png");
  });

  it("gives the default headshot for a player the map lacks", () => {
    expect(headshotSrc({}, "4046")).toBe(HEADSHOT_FALLBACK);
  });
});

describe("sleeperHeadshot", () => {
  it("names the Sleeper CDN image of the player id, the canonical player ID", () => {
    expect(sleeperHeadshot("4046")).toBe("https://sleepercdn.com/content/nfl/players/4046.jpg");
  });
});

describe("HEADSHOT_FALLBACK", () => {
  it("sits at the site root, because each client serves at the root of its domain", () => {
    expect(HEADSHOT_FALLBACK).toBe("/images/headshot-default.svg");
  });
});
