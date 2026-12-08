'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type {
  ChapterStatRow,
  DailyActivityRow,
  SubjectStatRow,
} from '@/lib/pyq/types'

export function SubjectAccuracyChart({ data }: { data: SubjectStatRow[] }) {
  const rows = data.map((d) => ({
    subject: d.subjectId,
    accuracy: Math.round(d.accuracy * 100),
    attempted: d.attempted,
  }))
  if (rows.length === 0) {
    return <EmptyChart label="No subject data yet" />
  }
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--edge)" />
          <XAxis dataKey="subject" tick={{ fill: 'var(--ink-soft)', fontSize: 12 }} />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: 'var(--ink-soft)', fontSize: 12 }}
          />
          <Tooltip />
          <Bar dataKey="accuracy" fill="var(--teal)" name="Accuracy %" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ActivityLineChart({ data }: { data: DailyActivityRow[] }) {
  const rows = data.map((d) => ({
    date: d.activityDate.slice(5),
    solved: d.questionsSolved,
    correct: d.correctCount,
  }))
  if (rows.length === 0) {
    return <EmptyChart label="No activity in this range" />
  }
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <LineChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--edge)" />
          <XAxis dataKey="date" tick={{ fill: 'var(--ink-soft)', fontSize: 11 }} />
          <YAxis tick={{ fill: 'var(--ink-soft)', fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="solved"
            stroke="var(--teal)"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="correct"
            stroke="var(--correct)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ChapterAccuracyChart({ data }: { data: ChapterStatRow[] }) {
  const rows = data.slice(0, 12).map((d) => ({
    name: d.chapterName.length > 18 ? d.chapterName.slice(0, 16) + '…' : d.chapterName,
    accuracy: Math.round(d.accuracy * 100),
  }))
  if (rows.length === 0) {
    return <EmptyChart label="No chapter stats yet" />
  }
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--edge)" />
          <XAxis type="number" domain={[0, 100]} tick={{ fill: 'var(--ink-soft)', fontSize: 11 }} />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fill: 'var(--ink-soft)', fontSize: 10 }}
          />
          <Tooltip />
          <Bar dataKey="accuracy" fill="var(--teal-bright)" name="Accuracy %" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="flex h-48 items-center justify-center text-sm text-ink-soft">
      {label}
    </div>
  )
}
