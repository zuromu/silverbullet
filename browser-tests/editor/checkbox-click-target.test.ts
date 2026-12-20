import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { build } from "esbuild";
import * as sass from "sass";

test("clicking anywhere in a task checkbox's box toggles it", async ({
  page,
}) => {
  // The box around a task checkbox shows a pointer cursor over its whole
  // width, so a click anywhere in it must toggle the task, not only a click
  // on the tiny <input>.
  const styles = sass.compile(
    fileURLToPath(new URL("../../client/styles/main.scss", import.meta.url)),
  ).css;
  await page.addStyleTag({ content: styles });
  await page.addStyleTag({
    content: "#sb-main { font: 24px monospace; }",
  });

  const bundle = await build({
    stdin: {
      resolveDir: fileURLToPath(new URL("../../client/", import.meta.url)),
      contents: `
        import { EditorState } from "@codemirror/state";
        import { EditorView } from "@codemirror/view";
        import { extendedMarkdownLanguage } from "./markdown_parser/parser.ts";
        import { taskListPlugin } from "./codemirror/syntax/task.ts";
        const doc = "- [ ] task item";
        const hits = [];
        const main = document.createElement("div");
        main.id = "sb-main";
        document.body.append(main);
        let view;
        view = new EditorView({
          parent: main,
          state: EditorState.create({
            doc,
            extensions: [
              extendedMarkdownLanguage,
              taskListPlugin({
                onCheckboxClick: (pos) => hits.push(pos),
                getView: () => view,
              }),
            ],
          }),
        });
        globalThis.view = view;
        globalThis.hits = hits;
      `,
    },
    bundle: true,
    write: false,
    format: "iife",
    jsx: "automatic",
    jsxImportSource: "preact",
    logLevel: "silent",
  });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });

  const box = page.locator(".sb-checkbox");
  const input = box.locator("input[type=checkbox]");
  const boxRect = await box.boundingBox();
  const inputRect = await input.boundingBox();
  expect(boxRect).not.toBeNull();
  expect(inputRect).not.toBeNull();
  // A point inside the box but left of the input itself.
  expect(boxRect!.x + 2).toBeLessThan(inputRect!.x);
  await page.mouse.click(boxRect!.x + 2, boxRect!.y + boxRect!.height / 2);

  const hits = await page.evaluate(() => (globalThis as any).hits);
  expect(hits).toHaveLength(1);
  expect(hits[0]).toBeGreaterThanOrEqual(2);
  expect(hits[0]).toBeLessThanOrEqual(5);
});
