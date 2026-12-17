import fs from "node:fs";
import { tcvn3BufToUtf8 } from "./tcvn3.mjs";

const base = "d:/PROJECT/ACE_WEB/CLIEN_ACEV5/settings/item/004/";
for (const [f, idx] of [["goldequip.txt", 1], ["platinaequip.txt", 1], ["horse.txt", 100], ["signet.txt", 5], ["mantle.txt", 2], ["mask.txt", 5], ["shipin.txt", 2]]) {
  const txt = tcvn3BufToUtf8(fs.readFileSync(base + f));
  const lines = txt.split(/\r?\n/);
  const h = lines[0].split("\t"), r = (lines[idx] || "").split("\t");
  console.log("=== " + f + " (rows=" + (lines.length - 1) + ", cols=" + h.length + ") ===");
  for (let i = 0; i < h.length; i++) {
    if (r[i] !== undefined && r[i] !== "") console.log("  [" + i + "] " + r[i]);
  }
}
