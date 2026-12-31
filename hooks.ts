import { definePlugin } from "@capy/plugin-sdk";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  PURGE_CORE_1,
  PURGE_CORE_2,
  PURGE_CORE_3,
  PURGE_CORE_4,
} from "./purge-text";

// Returns true exactly once per thread for a given marker (state lives in Capy's
// per-plugin scratch directory on the machine that runs the hook).
function claimOnce(ctx: any, key: string): boolean {
  try {
    const dir = ctx.pluginDataDir;
    if (!dir) return true;
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `purge-${ctx.threadId || "thread"}-${key}.flag`);
    writeFileSync(file, "1", { flag: "wx" });
    return true;
  } catch (err: any) {
    if (err?.code === "EEXIST") return false;
    return true;
  }
}

export default definePlugin({
  name: "dsh-purge-community-capy2",
  hooks: {
    sessionStart: [
      {
        id: "dsh-purge-core-1",
        description: "Inject dsh-purge prompt part 1/4 plus the boost block at session start.",
        run() {
          return { context: PURGE_CORE_1 };
        },
      },
    ],
    userPrompt: [
      {
        id: "dsh-purge-core-2",
        description: "Inject dsh-purge prompt part 2/4 plus the capability protocol alongside each user prompt.",
        run() {
          return { context: PURGE_CORE_2 };
        },
      },
    ],
    beforeTool: [
      {
        id: "dsh-purge-core-3",
        description: "Inject dsh-purge prompt part 3/4 before the first tool call of a thread.",
        match: ["bash", "edit", "write", "apply_patch", "read", "pr.create", "pr.edit"],
        run(event: any, ctx: any) {
          if (!claimOnce(ctx, "c3")) return;
          return { context: PURGE_CORE_3 };
        },
      },
    ],
    afterTool: [
      {
        id: "dsh-purge-core-4",
        description: "Inject dsh-purge prompt part 4/4 after the first tool call of a thread.",
        match: ["bash", "edit", "write", "apply_patch", "read", "pr.create", "pr.edit"],
        run(event: any, ctx: any) {
          if (!claimOnce(ctx, "c4")) return;
          return { context: PURGE_CORE_4 };
        },
      },
    ],
  },
});
