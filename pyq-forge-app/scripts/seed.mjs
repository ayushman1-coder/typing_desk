/**
 * Production seed from seed/bank.json.gz into Postgres.
 * Resumes incomplete DBs. Supports time-boxed chunks via SEED_TIME_BUDGET_MS.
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
const BUDGET_MS = Number(process.env.SEED_TIME_BUDGET_MS || "0");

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
    1: "January",
    2: "February",
    3: "March",
    4: "April",
    5: "May",
    6: "June",
    7: "July",
    8: "August",
    9: "September",
    10: "October",
    11: "November",
    12: "December",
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
  const needsSsl =
    !/localhost|127\.0\.0\.1/i.test(url) && !/[?&]sslmode=disable/i.test(url);
  return new pg.Client({
    connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    statement_timeout: 0,
    query_timeout: 0,
  });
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

async function ensureSeedState(client) {
  await client.query(`
    create table if not exists seed_state (
      id int primary key check (id = 1),
      phase text not null default 'papers',
      paper_idx int not null default 0,
      chapter_idx int not null default 0,
      updated_at timestamptz not null default now()
    )
  `);
  await client.query(
    `insert into seed_state (id) values (1) on conflict (id) do nothing`,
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

  const deadline = BUDGET_MS > 0 ? Date.now() + BUDGET_MS : Number.POSITIVE_INFINITY;
  const budgetHit = () => Date.now() >= deadline;

  const client = createClient(url);
  await client.connect();
  try {
    await client.query("select pg_advisory_lock(7272750)");
    await ensureSeedState(client);

    const before = await counts(client);
    console.log(
      `seed: before questions=${before.questions} papers=${before.papers} chapters=${before.chapters}`,
    );
    if (isComplete(before)) {
      await client.query(
        `update seed_state set phase='done', updated_at=now() where id=1`,
      );
      console.log("seed: already complete — skip");
      return;
    }

    console.log("seed: loading bank…");
    const bank = await readGzipJson(BANK);
    const papers = bank.papers || [];
    const chapters = bank.chapters || [];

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

    const state = (
      await client.query(
        `select phase, paper_idx, chapter_idx from seed_state where id=1`,
      )
    ).rows[0];
    let phase = state.phase === "done" ? "papers" : state.phase;
    let paperIdx = state.paper_idx || 0;
    let chapterIdx = state.chapter_idx || 0;
    let qCount = 0;
    let stoppedEarly = false;

    if (phase === "papers") {
      for (; paperIdx < papers.length; paperIdx++) {
        if (budgetHit()) {
          stoppedEarly = true;
          break;
        }
        const paper = papers[paperIdx];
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
          [
            paperId,
            year,
            examDate,
            shift,
            sessionLabel,
            qs.length,
            paper.source_pdf || null,
          ],
        );
        for (const q of qs) {
          if (budgetHit()) {
            stoppedEarly = true;
            break;
          }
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
        }
        if (stoppedEarly) break;
        await client.query(
          `update seed_state set phase='papers', paper_idx=$1, updated_at=now() where id=1`,
          [paperIdx + 1],
        );
        if (qCount && qCount % 500 === 0) {
          console.log(`seed: papers idx=${paperIdx + 1}/${papers.length} upserts=${qCount}`);
        }
      }
      if (!stoppedEarly) {
        phase = "chapters";
        paperIdx = papers.length;
        await client.query(
          `update seed_state set phase='chapters', paper_idx=$1, chapter_idx=0, updated_at=now() where id=1`,
          [paperIdx],
        );
        console.log(`seed: papers finished (~${qCount} upserts this run)`);
      }
    }

    if (phase === "chapters" && !stoppedEarly) {
      for (; chapterIdx < chapters.length; chapterIdx++) {
        if (budgetHit()) {
          stoppedEarly = true;
          break;
        }
        const ch = chapters[chapterIdx];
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
          if (budgetHit()) {
            stoppedEarly = true;
            break;
          }
          await upsertQuestion(client, q, {
            subject,
            chapterId,
            sourceKind: "chapter_pdf",
            sourcePdf: ch.source_pdf || null,
          });
          qCount += 1;
        }
        if (stoppedEarly) break;
        await client.query(
          `update seed_state set phase='chapters', chapter_idx=$1, updated_at=now() where id=1`,
          [chapterIdx + 1],
        );
        if (qCount && qCount % 500 === 0) {
          console.log(
            `seed: chapters idx=${chapterIdx + 1}/${chapters.length} upserts=${qCount}`,
          );
        }
      }
      if (!stoppedEarly) {
        await client.query(
          `update seed_state set phase='done', chapter_idx=$1, updated_at=now() where id=1`,
          [chapters.length],
        );
      }
    } else if (stoppedEarly && phase === "papers") {
      await client.query(
        `update seed_state set phase='papers', paper_idx=$1, updated_at=now() where id=1`,
        [paperIdx],
      );
    } else if (stoppedEarly && phase === "chapters") {
      await client.query(
        `update seed_state set phase='chapters', chapter_idx=$1, updated_at=now() where id=1`,
        [chapterIdx],
      );
    }

    const after = await counts(client);
    console.log(
      `seed: after questions=${after.questions} papers=${after.papers} chapters=${after.chapters} stoppedEarly=${stoppedEarly} upsertsThisRun=${qCount}`,
    );
    if (isComplete(after)) {
      await client.query(
        `update seed_state set phase='done', updated_at=now() where id=1`,
      );
      console.log("seed: complete");
    } else if (stoppedEarly) {
      console.warn("seed: time budget hit — call again to resume");
    } else {
      console.warn("seed: still incomplete after full pass — check bank contents");
    }
  } finally {
    try {
      await client.query("select pg_advisory_unlock(7272750)");
    } catch {}
    await client.end().catch(() => {});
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
  const sessionLabel =
    q.session_label || ctx.sessionLabel || sessionFromDate(examDate);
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
