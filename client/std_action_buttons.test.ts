import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import {
  type ConfiguredActionButton,
  visibleActionButtons,
} from "./action_buttons.ts";
import { loadConfig } from "./boot_config.ts";
import { extractSpaceLuaFromPageText } from "./space_lua_blocks_test_util.ts";

const STD = "libraries/Library/Std";

async function stdConfig() {
  const pages = [
    `${STD}/APIs/Schema.md`,
    `${STD}/Config.md`,
    `${STD}/APIs/Tag.md`,
    `${STD}/Infrastructure/Root Tags.md`,
  ];
  const lua = pages
    .map((path) => extractSpaceLuaFromPageText(readFileSync(path, "utf8")))
    .join("\n");
  return loadConfig([{ ref: "test", code: lua }], {}, false);
}

test("the default Workbench button is shown in a read-only space", async () => {
  const config = await stdConfig();
  const buttons = config.get<ConfiguredActionButton[]>("actionButtons", []);
  const workbench = buttons.filter((b) => b.command === "Workbench: Toggle");
  expect(workbench).toHaveLength(1);
  expect(
    visibleActionButtons(workbench, {
      isMobile: false,
      isStandalone: false,
      accountManaged: false,
      readOnly: true,
    }),
  ).toHaveLength(1);
});
