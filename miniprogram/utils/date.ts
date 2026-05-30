const padNumber = (value: number): string => value < 10 ? `0${value}` : `${value}`

export const formatDate = (date: Date): string => {
  const year = date.getFullYear()
  const month = padNumber(date.getMonth() + 1)
  const day = padNumber(date.getDate())

  return `${year}-${month}-${day}`
}

export const formatTimeOnly = (date: Date): string => {
  const hour = padNumber(date.getHours())
  const minute = padNumber(date.getMinutes())

  return `${hour}:${minute}`
}

export const getTodayDate = (): string => formatDate(new Date())

export const getCurrentTime = (): string => formatTimeOnly(new Date())

export const createTimestamp = (date: string, time: string): number => {
  const [yearText, monthText, dayText] = date.split('-')
  const [hourText, minuteText] = time.split(':')
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const hour = Number(hourText)
  const minute = Number(minuteText)

  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime()
}

export const getRecentDates = (days: number): string[] => {
  const result: string[] = []
  const today = new Date()

  for (let index = 0; index < days; index += 1) {
    const date = new Date(today)
    date.setDate(today.getDate() - index)
    result.push(formatDate(date))
  }

  return result
}

export const formatDisplayDate = (date: string): string => {
  const [yearText, monthText, dayText] = date.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)

  if (!year || !month || !day) {
    return date
  }

  const today = getTodayDate()
  if (date === today) {
    return `今天 ${month}月${day}日`
  }

  return `${month}月${day}日`
}

export const formatWeekday = (date: string): string => {
  const timestamp = createTimestamp(date, '00:00')
  const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

  return weekNames[new Date(timestamp).getDay()]
}
