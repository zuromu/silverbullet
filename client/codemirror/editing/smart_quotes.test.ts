import {
  EditorSelection,
  EditorState,
  type TransactionSpec,
} from "@codemirror/state";
import { expect, test } from "vitest";
import type { Client } from "../../client.ts";
import { extendedMarkdownLanguage } from "../../markdown_parser/parser.ts";
import { createSmartQuoteKeyBindings } from "./smart_quotes.ts";

function clientStub(): Client {
  return {
    config: { get: (_key: string, fallback: unknown) => fallback },
  } as unknown as Client;
}

function pressQuote(
  doc: string,
  key: '"' | "'",
  cursor = doc.length,
): { doc: string; handled: boolean } {
  let state = EditorState.create({
    doc,
    selection: EditorSelection.cursor(cursor),
    extensions: [extendedMarkdownLanguage],
  });
  const target = {
    get state() {
      return state;
    },
    dispatch(spec: TransactionSpec) {
      state = state.update(spec).state;
    },
  };
  let handled = false;
  for (const binding of createSmartQuoteKeyBindings(clientStub())) {
    if (binding.any?.(target as any, { key } as KeyboardEvent)) {
      handled = true;
      break;
    }
  }
  if (!handled) {
    // Default typing behavior when no key binding intercepts the key
    state = state.update(state.replaceSelection(key)).state;
  }
  return { doc: state.doc.toString(), handled };
}

test("keeps quotes straight while typing inline code", () => {
  const result = pressQuote("Print `print(", '"');
  expect(result.handled).toBe(false);
  expect(result.doc).toBe('Print `print("');
});

test("keeps apostrophes straight while typing a wiki link page name", () => {
  const result = pressQuote("[[Mike", "'");
  expect(result.handled).toBe(false);
  expect(result.doc).toBe("[[Mike'");
});

test("keeps quotes straight while typing a link title", () => {
  const result = pressQuote("[link](http://example.com ", '"');
  expect(result.handled).toBe(false);
  expect(result.doc).toBe('[link](http://example.com "');
});

test("leaves quotes straight inside finished inline code", () => {
  const result = pressQuote("`ab`", '"', 3);
  expect(result.handled).toBe(false);
  expect(result.doc).toBe('`ab"`');
});

test("still curls quotes in plain text", () => {
  expect(pressQuote("Hello ", '"').doc).toBe("Hello “");
  expect(pressQuote("don", "'").doc).toBe("don’");
});

test("still curls quotes after a completed link or wiki link", () => {
  expect(pressQuote("[link](http://example.com) ", '"').doc).toBe(
    "[link](http://example.com) “",
  );
  expect(pressQuote("[link](http://example.com) (", '"').doc).toBe(
    "[link](http://example.com) (“",
  );
  expect(pressQuote("[[Page]] ", '"').doc).toBe("[[Page]] “");
});
