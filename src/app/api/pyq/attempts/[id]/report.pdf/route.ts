import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { notFound, requireGuest } from '../../../../../../lib/pyq/http'
import {
  getAttempt,
  getAttemptQuestions,
} from '../../../../../../lib/pyq/queries'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const guest = await requireGuest(request)
  if (guest instanceof Response) return guest

  const attempt = await getAttempt(id, guest)
  if (!attempt) return notFound('attempt_not_found')
  if (attempt.status !== 'submitted') {
    return Response.json(
      { error: 'attempt_not_submitted' },
      { status: 400, headers: { 'cache-control': 'private, no-store' } },
    )
  }

  const questions = await getAttemptQuestions(id, { includeAnswers: true })
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  doc.setFontSize(16)
  doc.text('JEE Main PYQ — Attempt Report', 40, 48)
  doc.setFontSize(11)
  doc.text(attempt.title, 40, 70)
  doc.text(
    `Score: ${attempt.marksObtained} / ${attempt.maxMarks}  |  Correct: ${attempt.correctCount}  |  Incorrect: ${attempt.incorrectCount}  |  Unattempted: ${attempt.unattemptedCount}`,
    40,
    90,
  )
  doc.text(
    `Accuracy: ${Math.round((attempt.accuracy ?? 0) * 100)}%  |  Mode: ${attempt.mode}`,
    40,
    108,
  )

  autoTable(doc, {
    startY: 128,
    head: [['#', 'QID', 'Status', 'Marks', 'Time (s)']],
    body: questions.map((q, i) => [
      String(i + 1),
      q.questionId.slice(0, 18),
      q.isCorrect == null ? '—' : q.isCorrect ? 'Correct' : 'Wrong',
      String(q.marksAwarded ?? 0),
      String(q.activeSeconds),
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [31, 92, 74] },
  })

  const buffer = Buffer.from(doc.output('arraybuffer'))
  return new Response(buffer, {
    status: 200,
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="attempt-${id}.pdf"`,
      'cache-control': 'private, no-store',
    },
  })
}
