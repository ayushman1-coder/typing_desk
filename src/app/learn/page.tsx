import { redirect } from 'next/navigation'

/** Legacy /learn bookmarks → home Learn (adaptive). */
export default function LearnRedirectPage() {
  redirect('/')
}
