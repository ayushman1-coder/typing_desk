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
  try {
    return katex.renderToString(src, {
      throwOnError: false,
      displayMode,
      strict: "ignore",
      trust: false,
    });
  } catch {
    return escapeHtml(src);
  }
}

type Part = { type: "text" | "math"; value: string; display: boolean };

function endsWithWord(value: string) {
  return /[A-Za-z0-9),.]$/.test(value);
}

function startsWithWord(value: string) {
  return /^[A-Za-z0-9(]/.test(value);
}

/** Dataset often glues math to words: of$10$observations → of 10 observations */
function joinParts(parts: Part[]): string {
  const rebuilt: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    if (part.type === "text") {
      let text = escapeHtml(part.value);
      const prevPart = parts[i - 1];
      if (prevPart?.type === "math" && startsWithWord(part.value)) {
        text = " " + text.replace(/^\s+/, "");
      }
      const nextPart = parts[i + 1];
      if (nextPart?.type === "math" && endsWithWord(part.value)) {
        text = text.replace(/\s+$/, "") + " ";
      }
      rebuilt.push(text);
    } else {
      rebuilt.push(renderLatex(part.value, part.display));
    }
  }
  return rebuilt.join("");
}

function splitMixedLatex(src: string): Part[] {
  // Support $$...$$, $...$, \[...\], \(...\)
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
    else if (m[3] != null) parts.push({ type: "math", value: m[3], display: false });
    else parts.push({ type: "math", value: m[4]!, display: false });
    last = m.index + m[0].length;
  }
  if (last < src.length) {
    parts.push({ type: "text", value: src.slice(last), display: false });
  }
  if (!parts.length) parts.push({ type: "text", value: src, display: false });
  return parts;
}

/**
 * Renders dataset latex safely via KaTeX only (never raw HTML).
 * Supports bare latex strings and `$` / `$$` / `\(`/`\[` delimited mixed text.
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

    // Bare latex stems (common in PYQ datasets) — no delimiters
    if (!hasDelim) {
      return renderLatex(src, display);
    }

    const parts = splitMixedLatex(src).map((p) =>
      p.type === "math" ? { ...p, display: display || p.display } : p,
    );
    return joinParts(parts);
  }, [latex, display]);

  return (
    <span
      className={clsx("math-text leading-relaxed", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
