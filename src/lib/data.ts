import { z } from 'zod'

export const Day = z.object({ date: z.string(), total: z.number(), people: z.record(z.string(), z.number()) })
export const Overview = z.object({
  total: z.number(), sourceRecords: z.number(), selectedRecords: z.number(), service: z.number(),
  participants: z.record(z.string(), z.string()), first: z.string(), last: z.string(), periodEnd: z.string(),
  activeDays: z.number(), longestStreak: z.number(), textMessages: z.number(), words: z.number(),
  characters: z.number(), perPerson: z.record(z.string(), z.number()), mostActiveDay: Day.nullable(),
  mostActiveWeek: z.tuple([z.string(), z.number()]).nullable(), media: z.record(z.string(), z.number()),
  voiceSeconds: z.number(), reactions: z.number(), phrases: z.record(z.string(), z.number()),
})
export const Statistics = z.object({ hours: z.array(z.number()).length(24), weekdays: z.array(z.number()).length(7), months: z.array(z.number()).length(12) })
export const Vocabulary = z.object({ words: z.array(z.tuple([z.string(), z.number()])), emoji: z.array(z.tuple([z.string(), z.number()])) })
export const Memory = z.object({ id: z.string(), date: z.string(), text: z.string(), author: z.string(), sourceIds: z.array(z.number()), approved: z.literal(true) })
export type DayType = z.infer<typeof Day>
export type MemoryType = z.infer<typeof Memory>
export async function loadData() {
  const names = ['overview', 'calendar', 'statistics', 'vocabulary', 'memories'] as const
  const values = await Promise.all(names.map(async name => {
    const response = await fetch(`/data/${name}.json`)
    if (!response.ok) throw new Error(`Не удалось открыть ${name}.json`)
    return response.json() as Promise<unknown>
  }))
  return { overview: Overview.parse(values[0]), calendar: z.array(Day).parse(values[1]), statistics: Statistics.parse(values[2]), vocabulary: Vocabulary.parse(values[3]), memories: z.array(Memory).parse(values[4]) }
}
export const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
export const number = (n: number) => new Intl.NumberFormat('ru-RU').format(n)
export const prettyDate = (date: string) => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date.slice(0, 10) + 'T12:00:00Z'))
