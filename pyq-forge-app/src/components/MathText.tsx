"use client";

import katex from "katex";
import { useMemo } from "react";
import clsx from "clsx";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderLatex(src: string, displayMode: boolean) {
  let cleaned = src
    .replace(/\r\n/g, "\n")
    // Some imports store a literal \n sequence inside latex
    .replace(/\\n/g, "\n")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Common OCR/export glitches in unit vectors / blanks
  cleaned = cleaned
    .replace(/\b([ijk])\s*\^\s*(?=$|[^a-zA-Z{])/g, "\\hat{$1}")
    .replace(/_{3,}/g, "\\_\\_\\_\\_");
  if (!cleaned) return "";
  try {
    return katex.renderToString(cleaned, {
      throwOnError: false,
      displayMode,
      strict: "ignore",
      trust: false,
      macros: {
        "\\R": "\\mathbb{R}",
        "\\N": "\\mathbb{N}",
        "\\Z": "\\mathbb{Z}",
        "\\C": "\\mathbb{C}",
      },
    });
  } catch {
    return escapeHtml(cleaned);
  }
}

type Part = { type: "text" | "math"; value: string; display: boolean };

function endsWithWord(value: string) {
  return /[A-Za-z0-9),.]$/.test(value);
}

function startsWithWord(value: string) {
  return /^[A-Za-z0-9(]/.test(value);
}

function splitMixedLatex(src: string): Part[] {
  const re =
    /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;
  const parts: Part[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m.index > last) {
      parts.push({ type: "text", value: src.slice(last, m.index), display: false });
    }
    if (m[1] != null) parts.push({ type: "math", value: m[1], display: true });
    else if (m[2] != null) parts.push({ type: "math", value: m[2], display: true });
    else if (m[3] != null) {
      const body = m[3];
      parts.push({
        type: "math",
        value: body,
        display: body.length > 72 || /\\begin\{|\\dfrac|\\frac|\\int|\\sum/.test(body),
      });
    } else {
      parts.push({ type: "math", value: m[4]!, display: false });
    }
    last = m.index + m[0].length;
  }
  if (last < src.length) {
    parts.push({ type: "text", value: src.slice(last), display: false });
  }
  if (!parts.length) parts.push({ type: "text", value: src, display: false });
  return parts;
}

/** Put Statement I / II, Assertion / Reason, List I / II on their own lines. */
function structureProse(text: string): string {
  let t = text.replace(/\r\n/g, "\n");
  // Normalize literal backslash-n sequences sometimes present in imports
  t = t.replace(/\\n/g, "\n");

  t = t.replace(/\s*(Statement\s*[-–:]?\s*I{1,3}\s*:)/gi, "\n\n$1");
  t = t.replace(/\s*(Assertion\s*\(?\s*A\s*\)?\s*:)/gi, "\n\n$1");
  t = t.replace(/\s*(Reason\s*\(?\s*R\s*\)?\s*:)/gi, "\n\n$1");
  t = t.replace(/\s*(List\s*[-–]?\s*I{1,3}\b[^\n]*)/gi, "\n\n$1");
  t = t.replace(/\s*(Case\s*[-–:]?\s*(?:I{1,3}|[0-9]+)\s*:)/gi, "\n\n$1");
  // Roman enumeration used as I. / II. clauses
  t = t.replace(/(^|[\n.])\s*((?:I{1,3}|IV))\s*[\.:)]\s+/gm, "$1\n\n$2. ");
  // Option-like (A) (B) blocks in stems
  t = t.replace(/\s*(\([A-D]\))\s+/g, "\n$1 ");
  return t.replace(/\n{3,}/g, "\n\n").trim();
}

function proseToHtml(text: string): string {
  const structured = structureProse(text);
  return escapeHtml(structured)
    .replace(/\n\n/g, "<br/><br/>")
    .replace(/\n/g, "<br/>");
}

function joinParts(parts: Part[]): string {
  const rebuilt: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    if (part.type === "text") {
      let html = proseToHtml(part.value);
      const prevPart = parts[i - 1];
      if (prevPart?.type === "math" && startsWithWord(part.value.trimStart())) {
        html = " " + html.replace(/^(?:&nbsp;|\s|<br\/>)*/, "");
      }
      const nextPart = parts[i + 1];
      if (nextPart?.type === "math" && endsWithWord(part.value.trimEnd())) {
        html = html.replace(/(?:&nbsp;|\s|<br\/>)*$/, "") + " ";
      }
      rebuilt.push(html);
    } else {
      const mathHtml = renderLatex(part.value, part.display);
      rebuilt.push(
        part.display
          ? `<span class="math-display my-2 block overflow-x-auto">${mathHtml}</span>`
          : mathHtml,
      );
    }
  }
  return rebuilt.join("");
}

function looksLikeProse(src: string): boolean {
  if (/\n/.test(src)) return true;
  if (
    /\b(Statement|Assertion|Reason|Match List|Given below|Choose the|List-I|List I)\b/i.test(
      src,
    )
  ) {
    return true;
  }
  const words = src.trim().split(/\s+/).filter(Boolean).length;
  const commands = (src.match(/\\[a-zA-Z]+/g) || []).length;
  if (words >= 10 && commands <= Math.max(2, words / 4)) return true;
  // Options like "A, C & D Only"
  if (/^[A-E,\s&]+(?:only)?$/i.test(src.trim()) && src.includes("&")) return true;
  // Fill blanks
  if (/_{3,}/.test(src) && words >= 4) return true;
  return false;
}

function looksLikeLatexBlock(src: string): boolean {
  return /\\begin\{|\\dfrac|\\frac|\\int|\\sum|\\lim|\\mathrm|\\mathbb|\\left|\\right/.test(
    src,
  );
}

/**
 * Renders dataset latex safely via KaTeX only (never raw HTML).
 * Handles glued $math$, Statement I/II line breaks, and prose stems that
 * used to be wrongly fed to KaTeX as a single formula.
 */
export function MathText({
  latex,
  display = false,
  className,
}: {
  latex: string;
  display?: boolean;
  className?: string;
}) {
  const html = useMemo(() => {
    const src = latex || "";
    if (!src.trim()) return "";

    const hasDelim =
      src.includes("$") || src.includes("\\(") || src.includes("\\[");

    if (hasDelim) {
      const parts = splitMixedLatex(src).map((p) =>
        p.type === "math" ? { ...p, display: display || p.display } : p,
      );
      return joinParts(parts);
    }

    // No delimiters: decide prose vs pure latex
    if (looksLikeProse(src) && !looksLikeLatexBlock(src)) {
      return proseToHtml(src);
    }

    // Match-list / cases / equation blocks without $ — strip newlines for KaTeX
    if (looksLikeLatexBlock(src) || /\\[a-zA-Z]+/.test(src)) {
      return renderLatex(src, display || src.length > 80 || /\\begin\{/.test(src));
    }

    // Plain sentence
    return proseToHtml(src);
  }, [latex, display]);

  return (
    <span
      className={clsx("math-text leading-relaxed [&_.math-display]:text-[1.05em]", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
