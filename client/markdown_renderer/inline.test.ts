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

test("data URL images keep their inline source", () => {
  vi.stubGlobal("document", mediaTestDocument());
  const url = "data:image/png;base64,iVBORw0KGgo=";
  const element = createMediaElement({
    url,
    alias: "Logo",
    linktype: "markdownlink",
  });
  expect(element?.tagName).toBe("IMG");
  expect(element?.getAttribute("src")).toBe(url);
});
