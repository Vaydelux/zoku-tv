#!/usr/bin/env node
// Offline recovery utility. Splits a Zoku backup into merge-only parts.
// Never deletes the source file or accesses account credentials.
import { readFile, mkdir, writeFile, stat } from "node:fs/promises";
import { join } from "node:path";

const [source, output] = process.argv.slice(2);
if (!source || !output) {
  console.error("Usage: node scripts/split-library-backup.mjs <backup.json> <new-output-folder>");
  process.exit(1);
}

const info = await stat(source);
if (!info.isFile() || info.size > 50_000_000) throw new Error("Expected a JSON file no larger than 50 MB.");
const backup = JSON.parse(await readFile(source, "utf8"));
const sections = ["watchlist", "collections", "watchHistory"];
if (!backup || backup.app !== "zoku-tv" || backup.schema !== "library-backup" || backup.version !== 1 ||
    sections.some(key => !Array.isArray(backup[key]) || backup[key].some(row => !row || typeof row !== "object" || Array.isArray(row)))) {
  throw new Error("Expected a complete Zoku TV v1 library backup with three array sections.");
}
const empty = () => ({ app: "zoku-tv", schema: "library-backup", version: 1,
  exportedAt: backup.exportedAt, source: backup.source, watchlist: [], collections: [], watchHistory: [] });
const parts = [];
let part = empty();
let count = 0;
function flush() {
  if (count) parts.push(part);
  part = empty();
  count = 0;
}
for (const key of sections) {
  for (const row of backup[key]) {
    part[key].push(row);
    if (count >= 250 || part.collections.length > 40 || Buffer.byteLength(JSON.stringify(part), "utf8") > 1_800_000) {
      part[key].pop();
      flush();
      part[key].push(row);
      if (Buffer.byteLength(JSON.stringify(part), "utf8") > 1_800_000) throw new Error("A single record exceeds the supported import size.");
    }
    count++;
  }
}
flush();
if (!parts.length) throw new Error("Backup contains no records to merge.");
// Validate all parts before creating files; refuse to overwrite an existing folder.
await mkdir(output);
for (let i = 0; i < parts.length; i++) {
  const filename = "merge-part-" + String(i + 1).padStart(3, "0") + ".json";
  await writeFile(join(output, filename), JSON.stringify(parts[i]), { flag: "wx" });
}
await writeFile(join(output, "READ-ME.txt"), "Import each JSON part using MERGE, never Replace. Keep the original backup.\nEach part is independently committed; confirm success before proceeding.\n", { flag: "wx" });
console.log("Created " + parts.length + " merge-only parts; source preserved.");
