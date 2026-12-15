import { afterEach, expect, test, vi } from "vitest";
import { mediaTestDocument } from "../test_media_dom.ts";
import { createMediaElement } from "./inline.ts";

afterEach(() => vi.unstubAllGlobals());

test("wiki images containing colons use the local filesystem", () => {
  vi.stubGlobal("document", mediaTestDocument());
  const element = createMediaElement({
    url: "meeting:diagram.png",
    alias: "Diagram",
    linktype: "wikilink",
  });
  expect(element?.getAttribute("src")).toBe(".fs/meeting%3Adiagram.png");
});

test("markdown images with image data URLs render as images", () => {
  vi.stubGlobal("document", mediaTestDocument());
  const url = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";
  const element = createMediaElement({
    url,
    alias: "Pixel",
    linktype: "markdownlink",
  });
  expect(element?.tagName).toBe("IMG");
  expect(element?.getAttribute("src")).toBe(url);
});

test("data URLs that are not media are not rendered as media", () => {
  vi.stubGlobal("document", mediaTestDocument());
  expect(
    createMediaElement({
      url: "data:text/html,<b>hi</b>",
      alias: "",
      linktype: "markdownlink",
    }),
  ).toBeNull();
});
