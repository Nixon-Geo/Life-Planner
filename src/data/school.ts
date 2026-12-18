export const schoolKinds = {
  lesson: 'Plan lekcji i zastępstwa',
  assessment: 'Sprawdziany i kartkówki',
  homework: 'Zadania domowe',
  grade: 'Oceny',
  attendance: 'Frekwencja',
} as const

export const attendanceLabels = {
  present: 'Obecność',
  absent: 'Nieobecność',
  excused: 'Nieobecność usprawiedliwiona',
  late: 'Spóźnienie',
  excusedLate: 'Spóźnienie usprawiedliwione',
  released: 'Zwolnienie',
} as const

export type SchoolKind = keyof typeof schoolKinds
export type LessonStatus = 'scheduled' | 'substitution' | 'cancelled'

interface RecordFields {
  id: string
  day: string
  subject: string
  notes: string
}

export type SchoolEntry = RecordFields &
  (
    | {
        kind: 'lesson'
        title: string
        start: string
        end: string
        status: LessonStatus
      }
    | {
        kind: 'assessment'
        title: string
        start: string
        end: string
        type: 'exam' | 'quiz'
        status: 'scheduled' | 'cancelled'
      }
    | { kind: 'homework'; title: string }
    | { kind: 'grade'; value: string }
    | { kind: 'attendance'; status: keyof typeof attendanceLabels }
  )

export type StoredSchoolEntry = SchoolEntry & {
  key: string
  source: string
  revision: string
}
export interface SchoolImport {
  source: string
  entries: { entry: SchoolEntry; revision: string }[]
}
