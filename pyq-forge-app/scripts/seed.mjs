/**
 * Production seed:
 * 1) Extract seed/assets.tar.gz -> public/assets (once)
 * 2) If DATABASE_URL is set and questions table is empty, expand seed/bank.json.gz
 *    and run import-pyq.mjs
 */
import { existsSync, createReadStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { createGunzip } from "node:zlib";
import pg from "pg";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BANK = path.join(ROOT, "seed", "bank.json.gz");
const ASSETS_TAR = path.join(ROOT, "seed", "assets.tar.gz");
const ASSETS_DIR = path.join(ROOT, "public", "assets");
const TMP = path.join(ROOT, ".data", "seed-extract");

async function extractAssets() {
  if (!existsSync(ASSETS_TAR)) {
    console.log("seed: no assets archive, skipping image extract");
    return;
  }
  const marker = path.join(ASSETS_DIR, ".extracted");
  if (existsSync(marker)) {
    console.log("seed: assets already extracted");
    return;
  }
  await mkdir(path.join(ROOT, "public"), { recursive: true });
  console.log("seed: extracting assets…");
  await execFileAsync("tar", ["-xzf", ASSETS_TAR, "-C", path.join(ROOT, "public")]);
  await writeFile(marker, new Date().toISOString());
  console.log("seed: assets ready");
}

function readGzipJson(file) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    createReadStream(file)
      .pipe(createGunzip())
      .on("data", (c) => chunks.push(c))
      .on("error", reject)
      .on("end", () => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        } catch (err) {
          reject(err);
        }
      });
  });
}

async function expandBank() {
  const bank = await readGzipJson(BANK);
  await mkdir(path.join(TMP, "chapters"), { recursive: true });
  await mkdir(path.join(TMP, "full_papers"), { recursive: true });
  for (const ch of bank.chapters || []) {
    const subj = ch.subject || "unknown";
    await mkdir(path.join(TMP, "chapters", subj), { recursive: true });
    const name = `${ch.slug || String(ch.id || "chapter").split(":").pop()}.json`;
    await writeFile(path.join(TMP, "chapters", subj, name), JSON.stringify(ch));
  }
  for (const paper of bank.papers || []) {
    const year = String(paper.year || "unknown");
    await mkdir(path.join(TMP, "full_papers", year), { recursive: true });
    await writeFile(
      path.join(TMP, "full_papers", year, `${paper.id}.json`),
      JSON.stringify(paper),
    );
  }
}

function runImport() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, "scripts", "import-pyq.mjs")], {
      cwd: ROOT,
      env: { ...process.env, PYQ_DATA_DIR: TMP },
      stdio: "inherit",
    });
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`import-pyq exited ${code}`)),
    );
  });
}

async function main() {
  await extractAssets();

  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (!url) {
    console.log("seed: DATABASE_URL unset — skipping DB seed (use npm run import locally)");
    return;
  }
  if (!existsSync(BANK)) {
    console.log("seed: seed/bank.json.gz missing");
    return;
  }

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url,
  });
  await client.connect();
  let empty = true;
  try {
    const count = await client.query("select count(*)::int as c from questions");
    empty = (count.rows[0]?.c || 0) === 0;
    if (!empty) console.log(`seed: questions already present (${count.rows[0].c}), skip import`);
  } finally {
    await client.end();
  }

  if (!empty) return;
  console.log("seed: expanding bank and importing…");
  await expandBank();
  await runImport();
  console.log("seed: done");
}

await main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
