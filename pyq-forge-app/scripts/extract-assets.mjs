/**
 * Extract seed/assets.tar.gz (+ optional repair tar) into public/assets
 * so published builds actually serve figure/option images.
 *
 * Refuses path traversal, absolute paths, non-image extensions, and any
 * symlink / hardlink members (Python tarfile check — tar -t alone is not enough).
 */
import { existsSync, lstatSync, mkdirSync, readdirSync, rmSync, unlinkSync } from "node:fs";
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

function removeSymlinksRecursive(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) {
      unlinkSync(p);
      continue;
    }
    if (st.isDirectory()) removeSymlinksRecursive(p);
  }
}

function assertSafeArchive(tarPath, label) {
  // Validate member types + paths with Python tarfile (detects links gnu tar -t can miss).
  const script = `
import sys, tarfile, os
path = sys.argv[1]
label = sys.argv[2]
allowed = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}
with tarfile.open(path, "r:gz") as tf:
    for m in tf.getmembers():
        name = m.name.lstrip("./")
        if not name or name.startswith("/") or ".." in name.split("/") or "\\0" in name:
            raise SystemExit(f"{label}: refused unsafe path {m.name!r}")
        if m.issym() or m.islnk():
            raise SystemExit(f"{label}: refused link entry {m.name!r}")
        if m.isdir():
            if not (name == "assets" or name.startswith("assets/")):
                raise SystemExit(f"{label}: refused non-assets dir {m.name!r}")
            continue
        if not m.isfile():
            raise SystemExit(f"{label}: refused non-file entry {m.name!r} type={m.type!r}")
        if not name.startswith("assets/"):
            raise SystemExit(f"{label}: refused non-assets path {m.name!r}")
        ext = os.path.splitext(name)[1].lower()
        if ext not in allowed:
            raise SystemExit(f"{label}: refused non-image path {m.name!r}")
print("ok", sum(1 for _ in tarfile.open(path, "r:gz").getmembers()))
`;
  execFileSync("python3", ["-c", script, tarPath, label], { stdio: "inherit" });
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
  assertSafeArchive(tarPath, label);
  console.log(`extract-assets: extracting ${label}`);
  // Extract regular files/dirs only via Python filter (never materialize links).
  const extractScript = `
import tarfile, sys, os
path, dest, label = sys.argv[1], sys.argv[2], sys.argv[3]
allowed = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}
with tarfile.open(path, "r:gz") as tf:
    safe = []
    for m in tf.getmembers():
        name = m.name.lstrip("./")
        if m.issym() or m.islnk():
            raise SystemExit(f"{label}: refused link {m.name!r}")
        if m.isdir():
            if name == "assets" or name.startswith("assets/"):
                safe.append(m)
            continue
        if m.isfile() and name.startswith("assets/") and os.path.splitext(name)[1].lower() in allowed:
            safe.append(m)
    tf.extractall(dest, members=safe)
`;
  execFileSync("python3", ["-c", extractScript, tarPath, ASSET_ROOT, label], {
    stdio: "inherit",
  });
  removeSymlinksRecursive(ASSETS_DIR);
  return true;
}

mkdirSync(ASSET_ROOT, { recursive: true });
// Publish ships assets-critical.tar.gz. Full archive is optional/local.
safeExtract(ASSETS_CRITICAL_TAR, "seed/assets-critical.tar.gz", { force: true });
safeExtract(ASSETS_TAR, "seed/assets.tar.gz", { force: false });
safeExtract(ASSETS_REPAIR_TAR, "seed/assets-repair.tar.gz", { force: true });
console.log("extract-assets: done");
