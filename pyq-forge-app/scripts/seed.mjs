/**
 * Production seed from seed/bank.json.gz into Postgres.
 * Safe to re-run: resumes when the DB is only partly filled.
 */
import { existsSync, createReadStream, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGunzip } from "node:zlib";
import pg from "pg";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BANK = path.join(ROOT, "seed", "bank.json.gz");
const MIN_COMPLETE_QUESTIONS = 30000;
const MIN_COMPLETE_PAPERS = 190;
const MIN_COMPLETE_CHAPTERS = 90;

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

function createClient(url) {
  const needsSsl = !/localhost|127\.0\.0\.1/i.test(url) && !/[?&]sslmode=disable/i.test(url);
  return new pg.Client({
    connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    statement_timeout: 0,
    query_timeout: 0,
  });
}

async function withClient(url, fn) {
  let client = createClient(url);
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch(() => {});
  }
}

async function counts(client) {
  const [q, p, c] = await Promise.all([
    client.query("select count(*)::int as c from questions"),
    client.query("select count(*)::int as c from exam_papers"),
    client.query("select count(*)::int as c from chapters"),
  ]);
  return {
    questions: q.rows[0]?.c || 0,
    papers: p.rows[0]?.c || 0,
    chapters: c.rows[0]?.c || 0,
  };
}

function isComplete(c) {
  return (
    c.questions >= MIN_COMPLETE_QUESTIONS &&
    c.papers >= MIN_COMPLETE_PAPERS &&
    c.chapters >= MIN_COMPLETE_CHAPTERS
  );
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
  const bankStat = statSync(BANK);
  if (bankStat.size < 100000) {
    throw new Error(
      `seed: seed/bank.json.gz is only ${bankStat.size} bytes (likely a Git LFS pointer). Refusing to seed.`,
    );
  }

  await withClient(url, async (client) => {
    await client.query("select pg_advisory_lock(7272750)");
    try {
      const before = await counts(client);
      console.log(
        `seed: before questions=${before.questions} papers=${before.papers} chapters=${before.chapters}`,
      );
      if (isComplete(before)) {
        console.log("seed: already complete — skip");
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

      // Papers first so year-wise browse works even if a later chapter loop is interrupted.
      let qCount = 0;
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
          if (qCount % 1000 === 0) console.log(`seed: papers progress ~${qCount}`);
        }
      }
      console.log(`seed: papers done (~${qCount} upserts)`);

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
          if (qCount % 1000 === 0) console.log(`seed: chapters progress ~${qCount}`);
        }
      }

      const after = await counts(client);
      console.log(
        `seed: done questions=${after.questions} papers=${after.papers} chapters=${after.chapters}`,
      );
      if (!isComplete(after)) {
        console.warn(
          `seed incomplete: questions=${after.questions} papers=${after.papers} chapters=${after.chapters} — republish to resume`,
        );
      }
    } finally {
      await client.query("select pg_advisory_unlock(7272750)").catch(() => {});
    }
  });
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
  const searchText = [stemLatex, subject, String(year || "")]
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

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
      subject_id=excluded.subject_id,
      chapter_id=coalesce(excluded.chapter_id, questions.chapter_id),
      paper_id=coalesce(excluded.paper_id, questions.paper_id),
      stem_latex=excluded.stem_latex,
      correct_option=excluded.correct_option,
      correct_value=excluded.correct_value,
      year=coalesce(excluded.year, questions.year),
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

  // Skip rewriting options when the question already has some (faster resume).
  const existing = await client.query(
    `select 1 from question_options where question_id=$1 limit 1`,
    [q.id],
  );
  if (existing.rowCount > 0) return;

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
