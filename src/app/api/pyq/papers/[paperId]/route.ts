import { NextResponse } from 'next/server'
import { sql } from '../../../../../lib/db'

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ paperId: string }> },
) {
  const { paperId } = await ctx.params
  const papers = await sql(`select * from exam_papers where id = $1`, [paperId])
  if (!papers[0]) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }
  const questions = await sql(
    `select id, q_no, subject_id, type, section
     from questions where paper_id = $1
     order by q_no nulls last, id`,
    [paperId],
  )
  const schemes = await sql(
    `select * from marking_schemes where paper_id = $1`,
    [paperId],
  )
  return NextResponse.json({
    paper: papers[0],
    questions,
    markingSchemes: schemes,
  })
}
