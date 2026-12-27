import type { FingerId } from './fingers'
import type { UiLang } from './i18n'

/** Finger names a beginner can follow, in both languages. */
export const FINGER_NAMES: Record<UiLang, Record<FingerId, string>> = {
  en: {
    'left-pinky': 'Left little finger',
    'left-ring': 'Left ring finger',
    'left-middle': 'Left middle finger',
    'left-index': 'Left first finger',
    thumb: 'Thumb',
    'right-index': 'Right first finger',
    'right-middle': 'Right middle finger',
    'right-ring': 'Right ring finger',
    'right-pinky': 'Right little finger',
  },
  hi: {
    'left-pinky': 'बाईं कनिष्ठा',
    'left-ring': 'बाईं अनामिका',
    'left-middle': 'बाईं मध्यमा',
    'left-index': 'बाईं तर्जनी',
    thumb: 'अँगूठा',
    'right-index': 'दाईं तर्जनी',
    'right-middle': 'दाईं मध्यमा',
    'right-ring': 'दाईं अनामिका',
    'right-pinky': 'दाईं कनिष्ठा',
  },
}
