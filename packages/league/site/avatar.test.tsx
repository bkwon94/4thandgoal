/**
 * Tests for the Avatar part: the src, the silent and the named avatar, a size in pixels, and the default avatar on an error.
 * Tests for avatarSrc: the map of the week by roster id, and the default avatar at the site root.
 * They read only the attributes of the images, never a class name.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { Avatar } from "./avatar";
import { AVATAR_FALLBACK, avatarSrc } from "./images";

/* The image of the src and the default image, when each is on the page. */
function renderAvatar(element: React.ReactElement) {
  const { container } = render(element);
  const find = (src: string) =>
    container.querySelector(`img[src="${src}"]`) as HTMLImageElement | null;
  return { container, find };
}

afterEach(cleanup);

describe("Avatar", () => {
  it("renders the src it gets", () => {
    expect(renderAvatar(<Avatar src="avatars/1.png" />).find("avatars/1.png")).toBeTruthy();
  });

  it("is hidden from a screen reader with no name, because the team name sits next to it", () => {
    const { container, find } = renderAvatar(<Avatar src="avatars/1.png" />);
    expect((container.firstElementChild as HTMLElement).getAttribute("aria-hidden")).toBe("true");
    expect(find("avatars/1.png")?.getAttribute("alt")).toBe("");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("carries the name it gets, for a spot with no team name next to it", () => {
    const { find } = renderAvatar(<Avatar src="avatars/1.png" name="Team One" />);
    fireEvent.load(find("avatars/1.png") as HTMLImageElement);
    expect(screen.getByRole("img", { name: "Team One" })).toBeTruthy();
  });

  it("names the default image too, when the image fails", () => {
    const { find } = renderAvatar(<Avatar src="avatars/1.png" name="Team One" />);
    fireEvent.error(find("avatars/1.png") as HTMLImageElement);
    expect(screen.getByRole("img", { name: "Team One" }).getAttribute("src")).toBe(AVATAR_FALLBACK);
  });

  it("sets the width and the height from a size in pixels", () => {
    const { find } = renderAvatar(<Avatar src="avatars/1.png" size={64} />);
    const img = find("avatars/1.png") as HTMLImageElement;
    fireEvent.load(img);
    expect(img.style.width).toBe("64px");
    expect(img.style.height).toBe("64px");
  });

  it("sets no inline size for a named size", () => {
    const { find } = renderAvatar(<Avatar src="avatars/1.png" size="headshot" />);
    const img = find("avatars/1.png") as HTMLImageElement;
    fireEvent.load(img);
    expect(img.getAttribute("style")).toBeNull();
  });

  it("shows the default avatar in its place until the image loads", () => {
    const { find } = renderAvatar(<Avatar src="avatars/1.png" />);
    expect(find(AVATAR_FALLBACK)).toBeTruthy();
    fireEvent.load(find("avatars/1.png") as HTMLImageElement);
    expect(find(AVATAR_FALLBACK)).toBeNull();
  });

  it("shows the default avatar when the image fails", () => {
    const { find } = renderAvatar(<Avatar src="avatars/1.png" size={64} />);
    fireEvent.error(find("avatars/1.png") as HTMLImageElement);
    const fallback = find(AVATAR_FALLBACK) as HTMLImageElement;
    expect(fallback.style.width).toBe("64px");
    expect(fallback.getAttribute("alt")).toBe("");
  });
});

describe("avatarSrc", () => {
  it("reads the map by roster id", () => {
    expect(avatarSrc({ "4": "avatars/4.png" }, 4)).toBe("avatars/4.png");
  });

  it("gives the default avatar at the site root for a roster the map lacks", () => {
    expect(avatarSrc({}, 4)).toBe("/images/avatar-default.svg");
    expect(AVATAR_FALLBACK).toBe("/images/avatar-default.svg");
  });
});
