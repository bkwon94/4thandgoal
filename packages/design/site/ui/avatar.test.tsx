/**
 * Tests for the avatar wrapper: the pass-through of aria-label and data-agent-test, and the fallback before and after the image loads.
 * Each test reads the screen through the roles and the attributes that a reader or an agent sees.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar";

function Face({ src = "avatars/1.png" }: { src?: string }) {
  return (
    <Avatar aria-label="Team One" data-agent-test="face" role="img">
      <AvatarImage src={src} alt="" />
      <AvatarFallback>T1</AvatarFallback>
    </Avatar>
  );
}

afterEach(cleanup);

describe("Avatar", () => {
  it("passes aria-label and data-agent-test to the element with the role", () => {
    render(<Face />);
    const face = screen.getByRole("img", { name: "Team One" });
    expect(face.getAttribute("data-agent-test")).toBe("face");
  });

  it("shows the fallback while the image loads", () => {
    render(<Face />);
    expect(screen.getByText("T1")).toBeTruthy();
  });

  it("keeps the fallback when the image fails", () => {
    const { container } = render(<Face />);
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(screen.getByText("T1")).toBeTruthy();
  });

  it("drops the fallback when the image loads", () => {
    const { container } = render(<Face />);
    const img = container.querySelector("img") as HTMLImageElement;
    fireEvent.load(img);
    expect(screen.queryByText("T1")).toBeNull();
    expect(img.getAttribute("aria-hidden")).toBeNull();
  });
});
