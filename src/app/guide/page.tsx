import { permanentRedirect } from 'next/navigation'

/** Guide became My Plan. Old links and bookmarks still work. */
export default function GuideRedirectPage() {
  permanentRedirect('/plan')
}
