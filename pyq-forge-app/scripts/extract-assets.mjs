/**
 * Extract seed/assets.tar.gz (+ optional repair tar) into public/assets
 * so published builds actually serve figure/option images.
 */
import { existsSync, lstatSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSET_ROOT = path.join(ROOT, "public");
const ASSETS_DIR = path.join(ASSET_ROOT, "assets");
const ASSETS_CRITICAL_TAR = path.join(ROOT, "seed", "assets-critical.tar.gz");
const ASSETS_TAR = path.join(ROOT, "seed", "assets.tar.gz");
const ASSETS_REPAIR_TAR = path.join(ROOT, "seed", "assets-repair.tar.gz");
const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);

/** Ensure public/assets is a real directory (never a cross-repo symlink). */
function ensureRealAssetsDir({ reset = false } = {}) {
  mkdirSync(ASSET_ROOT, { recursive: true });
  if (existsSync(ASSETS_DIR)) {
    const st = lstatSync(ASSETS_DIR);
    if (st.isSymbolicLink() || reset) {
      console.log(
        st.isSymbolicLink()
          ? "extract-assets: replacing public/assets symlink with a real directory"
          : "extract-assets: resetting public/assets",
      );
      rmSync(ASSETS_DIR, { recursive: true, force: true });
    }
  }
  mkdirSync(ASSETS_DIR, { recursive: true });
}

function safeExtract(tarPath, label, { force = false } = {}) {
  if (!existsSync(tarPath)) {
    console.log(`extract-assets: skip missing ${label}`);
    return false;
  }
  // Critical pack always overlays; full archive only when assets dir is absent/empty.
  if (!force && label.includes("assets.tar.gz") && !label.includes("critical") && existsSync(ASSETS_DIR)) {
    console.log(`extract-assets: public/assets already present — skip ${label}`);
    return false;
  }
  // Critical extract must not follow a local symlink into another mount/repo.
  ensureRealAssetsDir({ reset: Boolean(force && label.includes("critical")) });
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
  // --no-same-owner avoids hardlink/xattr quirks on some hosts.
  execFileSync("tar", ["-xzf", tarPath, "-C", ASSET_ROOT, "--no-same-owner"], {
    stdio: "inherit",
  });
  return true;
}

mkdirSync(ASSET_ROOT, { recursive: true });
// Publish ships assets-critical.tar.gz (~35MB). Full archive is optional/local.
safeExtract(ASSETS_CRITICAL_TAR, "seed/assets-critical.tar.gz", { force: true });
safeExtract(ASSETS_TAR, "seed/assets.tar.gz", { force: false });
safeExtract(ASSETS_REPAIR_TAR, "seed/assets-repair.tar.gz", { force: true });
console.log("extract-assets: done");
