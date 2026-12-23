// @vitest-environment happy-dom
import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import type { WidgetType } from "@codemirror/view";
import { expect, test, vi } from "vitest";
import { buildExtendedMarkdownLanguage } from "../../markdown_parser/parser.ts";
import { CheckboxWidget, taskListPlugin } from "./task.ts";

function render() {
  const onClick = vi.fn();
  const wrap = new CheckboxWidget(false, false, 5, onClick, () => null).toDOM();
  const input = wrap.querySelector("input")!;
  return { onClick, wrap, input };
}

function click(target: Element, button = 0) {
  target.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button }));
  target.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button }));
}

test("clicking the checkbox toggles the task", () => {
  const { onClick, input } = render();
  click(input);
  expect(onClick).toHaveBeenCalledExactlyOnceWith(5);
});

test("clicking next to the checkbox, inside its pointer area, toggles the task", () => {
  const { onClick, wrap } = render();
  click(wrap);
  expect(onClick).toHaveBeenCalledExactlyOnceWith(5);
});

test("releasing a selection drag or a right-click over it does not toggle", () => {
  const { onClick, wrap } = render();
  wrap.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  click(wrap, 2);
  expect(onClick).not.toHaveBeenCalled();
});

test("tapping next to the checkbox toggles the task, swiping does not", () => {
  const { onClick, wrap } = render();
  wrap.dispatchEvent(new Event("touchend", { bubbles: true }));
  expect(onClick).toHaveBeenCalledExactlyOnceWith(5);
  wrap.dispatchEvent(new Event("touchmove", { bubbles: true }));
  wrap.dispatchEvent(new Event("touchend", { bubbles: true }));
  expect(onClick).toHaveBeenCalledOnce();
});

const makeCheckbox = (
  checked: boolean,
  disabled: boolean,
  fallbackPos: number,
) =>
  new CheckboxWidget(
    checked,
    disabled,
    fallbackPos,
    () => {},
    () => null,
  );

test("checkbox widgets that draw the same state stay equal when only their position moves", () => {
  expect(makeCheckbox(false, false, 5).eq(makeCheckbox(false, false, 42))).toBe(
    true,
  );
});

test("a checkbox widget differs when its checked or disabled state changes", () => {
  const base = makeCheckbox(false, false, 5);
  expect(base.eq(makeCheckbox(true, false, 5))).toBe(false);
  expect(base.eq(makeCheckbox(false, true, 5))).toBe(false);
});

test("task dropdown widgets for different tasks stay equal, so their DOM can be reused", () => {
  const field = taskListPlugin({
    onCheckboxClick: () => {},
    getView: () => null,
  });
  const doc = "- [TODO] one\n- [DOING] two";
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
  expect(widgets).toHaveLength(2);
  expect(widgets[0].eq(widgets[1])).toBe(true);
});
