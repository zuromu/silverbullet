import { readFileSync } from "node:fs";
import { highlightTree } from "@lezer/highlight";
import * as sass from "sass";
import { expect, test } from "vitest";
import { extendedMarkdownLanguage } from "./parser.ts";
import { editorHighlightStyle } from "../style.ts";

function classesFor(text: string, snippet: string): string[] {
  const tree = extendedMarkdownLanguage.parser.parse(text);
  const start = text.indexOf(snippet);
  const classes: string[] = [];
  highlightTree(tree, editorHighlightStyle(), (from, to, cls) => {
    if (from <= start && to >= start + snippet.length) {
      classes.push(cls);
    }
  });
  return classes.join(" ").split(" ");
}

// Our styleTags must win over @lezer/markdown's built-in ones for the same
// node names
test("Custom style tags override built-in markdown ones", () => {
  expect(classesFor("```space-lua\nprint(1)\n```\n", "space-lua")).toContain(
    "sb-code-info",
  );
  expect(classesFor("Hello\n\n---\n\nThere", "---")).toContain("sb-hr");
  expect(classesFor("Hello <!-- note --> there", "note")).toContain(
    "sb-comment",
  );
  expect(classesFor("E = mc^2^ here", "2")).toContain("sb-sup");
  expect(classesFor("H~2~O here", "2")).toContain("sb-sub");
});

// 900 renders strong text as black, visibly heavier than the bold weight the
// rest of the editor (and the browser default) uses.
test("Strong text is highlighted in the bold weight, not black", () => {
  expect(classesFor("**bold**", "bold")).toContain("sb-strong");
  const css = sass.compileString(
    readFileSync("client/styles/colors.scss", "utf-8"),
    { loadPaths: ["client/styles"], style: "expanded" },
  ).css;
  const rule = css.match(/\.sb-strong \{[^}]*\}/)?.[0] ?? "";
  expect(rule).toMatch(/font-weight:\s*700/);
});
