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
    });
  } catch {
    return escapeHtml(src);
  }
}

/**
 * Renders dataset latex safely via KaTeX only (never raw HTML).
 * Supports bare latex strings and `$` / `$$` delimited mixed text.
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

    // Bare latex stems (common in PYQ datasets) — no $ delimiters
    if (!src.includes("$")) {
      return renderLatex(src, display);
    }

    const parts: Array<{ type: "text" | "math"; value: string; display: boolean }> = [];
    const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src))) {
      if (m.index > last) {
        parts.push({ type: "text", value: src.slice(last, m.index), display: false });
      }
      if (m[1] != null) parts.push({ type: "math", value: m[1], display: true });
      else parts.push({ type: "math", value: m[2], display: false });
      last = m.index + m[0].length;
    }
    if (last < src.length) {
      parts.push({ type: "text", value: src.slice(last), display: false });
    }
    if (!parts.length) parts.push({ type: "text", value: src, display: false });

    return parts
      .map((p) => {
        if (p.type === "text") return escapeHtml(p.value);
        return renderLatex(p.value, display || p.display);
      })
      .join("");
  }, [latex, display]);

  return (
    <span
      className={clsx("math-text leading-relaxed", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
