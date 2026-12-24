import { expect, test } from "vitest";
import { parseBlock } from "../parse.ts";
import { LuaEnv, LuaStackFrame } from "../runtime.ts";
import { luaBuildStandardEnv } from "../stdlib.ts";
import { evalStatement } from "./compile.ts";

async function run(code: string): Promise<LuaEnv> {
  const chunk = parseBlock(code, {});
  const env = new LuaEnv(luaBuildStandardEnv());
  const sf = LuaStackFrame.createWithGlobalEnv(env, chunk.ctx);
  await evalStatement(chunk, env, sf);
  return env;
}

test("table constructor keeps only the first value of a non-last call", async () => {
  const env = await run(`
    local function pair()
      return 1, 2
    end
    t1 = { ("a b"):gsub(" ", "_"), "next" }
    t2 = { ("a b"):gsub(" ", "_") }
    t3 = { pair(), 10 }
  `);
  const t1 = env.get("t1") as any;
  const t2 = env.get("t2") as any;
  const t3 = env.get("t3") as any;
  expect(t1.length).toBe(2);
  expect(t1.get(1)).toBe("a_b");
  expect(t1.get(2)).toBe("next");
  expect(t2.length).toBe(2);
  expect(t2.get(1)).toBe("a_b");
  expect(t2.get(2)).toBe(1);
  expect(t3.length).toBe(2);
  expect(t3.get(1)).toBe(1);
  expect(t3.get(2)).toBe(10);
});
