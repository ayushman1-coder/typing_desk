import { json } from '../../../../lib/http'
import { listPaperTree, listYears } from '../../../../lib/queries'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [years, tree] = await Promise.all([listYears(), listPaperTree()])
    return json({ years, tree })
  } catch {
    return json({ years: [], tree: [] })
  }
}
