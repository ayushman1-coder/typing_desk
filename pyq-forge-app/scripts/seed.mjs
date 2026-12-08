/**
 * Production seed from seed/bank.json.gz into Postgres when empty.
 */
import { existsSync, createReadStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGunzip } from "node:zlib";
import pg from "pg";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BANK = path.join(ROOT, "seed", "bank.json.gz");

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

function titleFromSlug(slug) {
  return String(slug || "")
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function sessionFromDate(examDate) {
  if (!examDate) return null;
  const month = Number(String(examDate).slice(5, 7));
  const map = {
    1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June",
    7: "July", 8: "August", 9: "September", 10: "October", 11: "November", 12: "December",
  };
  return map[month] || null;
}

function normalizeType(t) {
  const v = String(t || "other");
  return ["mcq_single", "mcq_multi", "numerical", "assert_reason", "other"].includes(v)
    ? v
    : "other";
}

async function main() {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (!url) {
    console.log("seed: DATABASE_URL unset — skip");
    return;
  }
  if (!existsSync(BANK)) {
    throw new Error("seed: seed/bank.json.gz missing");
  }
  const { statSync } = await import("node:fs");
  const bankStat = statSync(BANK);
  if (bankStat.size < 100000) {
    throw new Error(
      `seed: seed/bank.json.gz is only ${bankStat.size} bytes (likely a Git LFS pointer). Refusing to seed.`,
    );
  }

  const needsSsl = !/localhost|127\.0\.0\.1/i.test(url) && !/[?&]sslmode=disable/i.test(url);
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });
  await client.connect();
  try {
    const count = await client.query("select count(*)::int as c from questions");
    if ((count.rows[0]?.c || 0) > 0) {
      console.log(`seed: already has ${count.rows[0].c} questions`);
      return;
    }

    console.log("seed: loading bank…");
    const bank = await readGzipJson(BANK);

    for (const [id, name] of [
      ["physics", "Physics"],
      ["chemistry", "Chemistry"],
      ["mathematics", "Mathematics"],
    ]) {
      await client.query(
        `insert into subjects (id, name) values ($1,$2) on conflict (id) do update set name=excluded.name`,
        [id, name],
      );
    }

    let qCount = 0;
    for (const ch of bank.chapters || []) {
      const subject = String(ch.subject || "").toLowerCase();
      const slug = ch.slug || String(ch.id || "").split(":").pop();
      const chapterId = ch.id || `${subject}:${slug}`;
      const name = titleFromSlug(slug);
      await client.query(
        `insert into chapters (id, subject_id, slug, name, source_pdf_url)
         values ($1,$2,$3,$4,$5)
         on conflict (id) do update set name=excluded.name`,
        [chapterId, subject, slug, name, ch.source_pdf || null],
      );
      for (const q of ch.questions || []) {
        await upsertQuestion(client, q, {
          subject,
          chapterId,
          sourceKind: "chapter_pdf",
          sourcePdf: ch.source_pdf || null,
        });
        qCount += 1;
        if (qCount % 2000 === 0) console.log(`seed: ${qCount} questions…`);
      }
    }

    for (const paper of bank.papers || []) {
      const paperId = paper.id;
      const year = paper.year;
      const shift = paper.shift ?? null;
      const examDate = paper.exam_date || null;
      const sessionLabel = sessionFromDate(examDate);
      const qs = paper.questions || [];
      await client.query(
        `insert into exam_papers (id, exam, year, exam_date, shift, session_label, question_count, source_pdf_url)
         values ($1,'jee-main',$2,$3,$4,$5,$6,$7)
         on conflict (id) do update set question_count=excluded.question_count`,
        [paperId, year, examDate, shift, sessionLabel, qs.length, paper.source_pdf || null],
      );
      for (const q of qs) {
        await upsertQuestion(client, q, {
          subject: q.subject,
          paperId,
          year,
          shift,
          examDate,
          sessionLabel,
          sourceKind: "full_paper_pdf",
          sourcePdf: paper.source_pdf || null,
        });
        qCount += 1;
        if (qCount % 2000 === 0) console.log(`seed: ${qCount} questions…`);
      }
    }
    console.log(`seed: done, questions upserted ~${qCount}`);
  } finally {
    await client.end();
  }
}

async function upsertQuestion(client, q, ctx) {
  const subject = String(q.subject || ctx.subject || "").toLowerCase();
  if (!["physics", "chemistry", "mathematics"].includes(subject)) return;
  const type = normalizeType(q.type);
  const stem = q.stem || {};
  const answer = q.answer || {};
  const solution = q.solution || {};
  const stemLatex = stem.latex || "";
  const year = q.year ?? ctx.year ?? null;
  const shift = q.shift ?? ctx.shift ?? null;
  const examDate = q.exam_date ?? ctx.examDate ?? null;
  const sessionLabel = q.session_label || ctx.sessionLabel || sessionFromDate(examDate);
  const searchText = [stemLatex, subject, String(year || "")].join(" ").replace(/\s+/g, " ").trim();

  await client.query(
    `insert into questions (
      id, subject_id, chapter_id, paper_id, q_no, section, type, stem_latex,
      marks, negative_marks, correct_option, correct_value, value_tolerance,
      solution_latex, solution_status, source_kind, source_pdf, source_pages,
      year, shift, exam_date, session_label, search_text, updated_at
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,
      $14,$15,$16,$17,$18,
      $19,$20,$21,$22,$23, now()
    )
    on conflict (id) do update set
      stem_latex=excluded.stem_latex,
      correct_option=excluded.correct_option,
      correct_value=excluded.correct_value,
      updated_at=now()`,
    [
      q.id,
      subject,
      ctx.chapterId || null,
      ctx.paperId || null,
      q.q_no ?? null,
      q.section ?? null,
      type,
      stemLatex,
      q.marks ?? null,
      q.negative_marks ?? null,
      answer.correct_option ?? null,
      answer.correct_value ?? null,
      answer.tolerance ?? 0,
      solution.latex ?? null,
      solution.status || "pending",
      ctx.sourceKind,
      ctx.sourcePdf || null,
      Array.isArray(q.source_pages) ? q.source_pages : null,
      year,
      shift,
      examDate,
      sessionLabel,
      searchText,
    ],
  );

  if (ctx.chapterId) {
    await client.query(
      `insert into question_chapters (question_id, chapter_id, is_primary)
       values ($1,$2,true) on conflict do nothing`,
      [q.id, ctx.chapterId],
    );
  }

  await client.query(`delete from question_options where question_id=$1`, [q.id]);
  let order = 0;
  for (const opt of q.options || []) {
    await client.query(
      `insert into question_options (question_id, label, latex, asset_id, sort_order)
       values ($1,$2,$3,null,$4)`,
      [q.id, opt.label, opt.latex || null, order++],
    );
  }
}

await main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
