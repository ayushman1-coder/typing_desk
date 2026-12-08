export type QuestionType =
  | 'mcq_single'
  | 'mcq_multi'
  | 'numerical'
  | 'assert_reason'
  | 'other'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type AttemptMode = 'practice' | 'test'

export type AttemptSourceType =
  | 'paper'
  | 'chapter'
  | 'custom'
  | 'revision'
  | 'bookmark'
  | 'wrong'
  | 'search'

export type AttemptStatus = 'in_progress' | 'submitted' | 'abandoned'

export type PaletteStatus =
  | 'not_visited'
  | 'not_answered'
  | 'answered'
  | 'marked_review'
  | 'answered_marked_review'

export type SubjectId = 'physics' | 'chemistry' | 'mathematics'

export interface QuestionOption {
  label: string
  latex: string | null
  assetUrl: string | null
}

export interface QuestionAsset {
  id: string
  path: string
  url: string | null
  kind: string
  role: string
  position: number
  alt: string | null
}

export interface Question {
  id: string
  subjectId: SubjectId | string
  chapterId: string | null
  paperId: string | null
  qNo: number | null
  section: string | null
  type: QuestionType
  stemLatex: string
  marks: number | null
  negativeMarks: number | null
  difficulty: Difficulty | null
  year: number | null
  shift: number | null
  sessionLabel: string | null
  examDate: string | null
  options: QuestionOption[]
  assets: QuestionAsset[]
  chapters?: { id: string; name: string; subjectId: string }[]
  topics?: { id: string; name: string }[]
  /** Present only when answers are allowed */
  correctOption?: string | null
  correctValue?: string | null
  valueTolerance?: number | null
  solutionLatex?: string | null
  solutionStatus?: string
}

export interface ExamPaper {
  id: string
  exam: string
  year: number
  examDate: string | null
  sessionLabel: string | null
  shift: number | null
  questionCount: number
  sourcePageUrl: string | null
  sourcePdfUrl: string | null
}

export interface PaperTreeYear {
  year: number
  sessions: PaperTreeSession[]
  questionCount: number
  paperCount: number
}

export interface PaperTreeSession {
  sessionLabel: string
  dates: PaperTreeDate[]
  questionCount: number
  paperCount: number
}

export interface PaperTreeDate {
  examDate: string | null
  shifts: PaperTreeShift[]
  questionCount: number
  paperCount: number
}

export interface PaperTreeShift {
  paperId: string
  shift: number | null
  questionCount: number
}

export interface ChapterSummary {
  id: string
  subjectId: string
  slug: string
  name: string
  questionCount: number
  topics?: { id: string; name: string; slug: string }[]
}

export interface SubjectChapters {
  id: string
  name: string
  chapters: ChapterSummary[]
}

export interface QuestionFilters {
  years?: number[]
  sessions?: string[]
  dates?: string[]
  shifts?: number[]
  subjects?: string[]
  chapterIds?: string[]
  topicIds?: string[]
  types?: QuestionType[]
  difficulties?: Difficulty[]
  paperId?: string
  limit?: number
  offset?: number
}

export interface AttemptSummary {
  id: string
  guestId: string
  mode: AttemptMode
  sourceType: AttemptSourceType
  title: string
  paperId: string | null
  filters: QuestionFilters
  questionIds: string[]
  durationSec: number | null
  startedAt: string
  submittedAt: string | null
  status: AttemptStatus
  totalQuestions: number
  attemptedCount: number
  correctCount: number
  incorrectCount: number
  unattemptedCount: number
  marksObtained: number
  maxMarks: number
  accuracy: number | null
  totalActiveSec: number
  reportJson?: unknown
}

export interface AttemptQuestion {
  id: string
  attemptId: string
  questionId: string
  orderIndex: number
  selectedOption: string | null
  numericalResponse: string | null
  isCorrect: boolean | null
  marksAwarded: number | null
  status: PaletteStatus
  activeSeconds: number
  question?: Question
}

export interface DashboardStats {
  totalAttempted: number
  totalCorrect: number
  totalIncorrect: number
  accuracy: number
  testsCompleted: number
  practiceSeconds: number
  testSeconds: number
  streak: number
  bookmarks: number
}

export interface SubjectStatRow {
  subjectId: string
  attempted: number
  correct: number
  incorrect: number
  accuracy: number
  avgSeconds: number
}

export interface ChapterStatRow {
  chapterId: string
  chapterName: string
  subjectId: string
  attempted: number
  correct: number
  incorrect: number
  accuracy: number
  avgSeconds: number
}

export interface DailyActivityRow {
  activityDate: string
  questionsSolved: number
  correctCount: number
  incorrectCount: number
  practiceSeconds: number
  testSeconds: number
  testsCompleted: number
}

export interface ScoreResult {
  isCorrect: boolean
  marksAwarded: number
}
