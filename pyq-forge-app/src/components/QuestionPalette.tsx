"use client";

import clsx from "clsx";

const COLORS: Record<string, string> = {
  not_visited: "var(--palette-not-visited)",
  not_answered: "var(--palette-not-answered)",
  answered: "var(--palette-answered)",
  marked_for_review: "var(--palette-marked)",
  answered_marked_for_review: "var(--palette-answered-marked)",
};

export function QuestionPalette({
  items,
  current,
  onJump,
}: {
  items: Array<{ position: number; status: string }>;
  current: number;
  onJump: (position: number) => void;
}) {
  return (
    <div className="panel rounded-xl p-3">
      <div className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Question palette</div>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
        {items.map((item) => (
          <button
            key={item.position}
            type="button"
            onClick={() => onJump(item.position)}
            className={clsx(
              "h-9 rounded-md text-sm font-semibold",
              current === item.position && "ring-2 ring-brand",
            )}
            style={{ background: COLORS[item.status] || COLORS.not_visited }}
          >
            {item.position}
          </button>
        ))}
      </div>
    </div>
  );
}
