/**
 * Extract seed/assets.tar.gz (+ optional repair tar) into public/assets
 * so published builds actually serve figure/option images.
 */
import { existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSET_ROOT = path.join(ROOT, "public");
const ASSETS_TAR = path.join(ROOT, "seed", "assets.tar.gz");
const ASSETS_REPAIR_TAR = path.join(ROOT, "seed", "assets-repair.tar.gz");
const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);

function safeExtract(tarPath, label, { force = false } = {}) {
  if (!existsSync(tarPath)) {
    console.log(`extract-assets: skip missing ${label}`);
    return false;
  }
  const dest = path.join(ASSET_ROOT, "assets");
  if (!force && existsSync(dest)) {
    console.log(`extract-assets: public/assets already present — skip ${label}`);
    return false;
  }
  mkdirSync(ASSET_ROOT, { recursive: true });
  const listing = execFileSync("tar", ["-tzf", tarPath], { encoding: "utf8" })
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  for (const entry of listing) {
    const normalized = entry.replace(/^\.?\//, "");
    if (
      !normalized ||
      normalized.startsWith("/") ||
      normalized.includes("..") ||
      normalized.includes("\0")
    ) {
      throw new Error(`${label}: refused unsafe path ${entry}`);
    }
    if (normalized.endsWith("/")) continue;
    if (!normalized.startsWith("assets/")) {
      throw new Error(`${label}: refused non-assets path ${entry}`);
    }
    const ext = path.extname(normalized).toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      throw new Error(`${label}: refused non-image path ${entry}`);
    }
  }
  console.log(`extract-assets: extracting ${label} (${listing.length} entries)`);
  execFileSync("tar", ["-xzf", tarPath, "-C", ASSET_ROOT], { stdio: "inherit" });
  return true;
}

mkdirSync(ASSET_ROOT, { recursive: true });
// Full archive: extract when missing. Repair tar always overlays.
safeExtract(ASSETS_TAR, "seed/assets.tar.gz", { force: false });
safeExtract(ASSETS_REPAIR_TAR, "seed/assets-repair.tar.gz", { force: true });
console.log("extract-assets: done");
