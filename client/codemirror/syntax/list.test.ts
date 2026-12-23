import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import type { WidgetType } from "@codemirror/view";
import { expect, test } from "vitest";
import { buildExtendedMarkdownLanguage } from "../../markdown_parser/parser.ts";
import { listBulletPlugin } from "./list.ts";

const field = listBulletPlugin();

function bulletWidgets(doc: string): WidgetType[] {
  const language = buildExtendedMarkdownLanguage();
  let state = EditorState.create({
    doc,
    selection: { anchor: doc.length },
    extensions: [language, field],
  });
  // Parse the whole document up front: the decorations are only as complete
  // as the tree was when the state was created.
  ensureSyntaxTree(state, doc.length, 5000);
  state = state.update({}).state;
  const widgets: WidgetType[] = [];
  state.field(field).between(0, Number.MAX_SAFE_INTEGER, (_from, _to, deco) => {
    if (deco.spec.widget) widgets.push(deco.spec.widget);
  });
  return widgets;
}

test("bullet widgets on different lines stay equal, so their DOM can be reused", () => {
  const widgets = bulletWidgets("* one\n* two\n* three");
  expect(widgets).toHaveLength(3);
  expect(widgets[0].eq(widgets[1])).toBe(true);
  expect(widgets[1].eq(widgets[2])).toBe(true);
});
