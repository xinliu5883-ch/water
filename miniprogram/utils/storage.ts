import {
  DEFAULT_CUP_VOLUME,
  DEFAULT_DAILY_CUP_TARGET,
  DailySummary,
  DrinkRecord,
  UserProfile,
  UserSettings,
} from '../types/index'
import {
  fetchProfileFromCloud,
  fetchRecordsFromCloud,
  fetchSettingsFromCloud,
  syncProfileToCloud,
  syncRecordToCloud,
  syncSettingsToCloud,
} from './cloud'
import { createTimestamp, getCurrentTime, getTodayDate } from './date'

const RECORDS_KEY = 'drink_records'
const SETTINGS_KEY = 'user_settings'
const PROFILE_KEY = 'user_profile'

const clampNumber = (value: number, min: number, max: number): number => {
  if (Number.isNaN(value)) {
    return min
  }

  return Math.min(Math.max(value, min), max)
}

const isRecord = (value: unknown): value is DrinkRecord => {
  const item = value as Partial<DrinkRecord>

  return (
    typeof item.id === 'string' &&
    typeof item.date === 'string' &&
    typeof item.time === 'string' &&
    typeof item.volume === 'number' &&
    typeof item.timestamp === 'number' &&
    typeof item.createdAt === 'number' &&
    typeof item.updatedAt === 'number'
  )
}

const sortRecords = (records: DrinkRecord[]): DrinkRecord[] => (
  [...records].sort((left, right) => left.timestamp - right.timestamp)
)

const runCloudTask = (task: Promise<unknown>): void => {
  task.catch((error) => {
    console.warn('云同步任务失败', error)
  })
}

export const getDefaultSettings = (): UserSettings => {
  const now = Date.now()

  return {
    dailyCupTarget: DEFAULT_DAILY_CUP_TARGET,
    defaultCupVolume: DEFAULT_CUP_VOLUME,
    dailyVolumeTarget: DEFAULT_DAILY_CUP_TARGET * DEFAULT_CUP_VOLUME,
    updatedAt: now,
  }
}

export const getUserSettings = (): UserSettings => {
  const stored = wx.getStorageSync(SETTINGS_KEY) as unknown
  const defaults = getDefaultSettings()

  if (!stored || typeof stored !== 'object') {
    return defaults
  }

  const value = stored as Partial<UserSettings>
  const dailyCupTarget = clampNumber(Number(value.dailyCupTarget), 1, 12)
  const defaultCupVolume = clampNumber(Number(value.defaultCupVolume), 50, 2000)
  const dailyVolumeTarget = clampNumber(
    Number(value.dailyVolumeTarget || dailyCupTarget * defaultCupVolume),
    50,
    24000
  )

  return {
    userId: value.userId,
    dailyCupTarget,
    defaultCupVolume,
    dailyVolumeTarget,
    updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : defaults.updatedAt,
  }
}

export const saveUserSettings = (settings: Pick<UserSettings, 'dailyCupTarget' | 'defaultCupVolume'>): UserSettings => {
  const dailyCupTarget = clampNumber(Number(settings.dailyCupTarget), 1, 12)
  const defaultCupVolume = clampNumber(Number(settings.defaultCupVolume), 50, 2000)
  const nextSettings: UserSettings = {
    ...getUserSettings(),
    dailyCupTarget,
    defaultCupVolume,
    dailyVolumeTarget: dailyCupTarget * defaultCupVolume,
    updatedAt: Date.now(),
  }

  wx.setStorageSync(SETTINGS_KEY, nextSettings)
  runCloudTask(syncSettingsToCloud(nextSettings))

  return nextSettings
}

export const getDefaultProfile = (): UserProfile => ({
  avatarUrl: '',
  nickName: '',
  updatedAt: Date.now(),
})

export const getUserProfile = (): UserProfile => {
  const stored = wx.getStorageSync(PROFILE_KEY) as unknown

  if (!stored || typeof stored !== 'object') {
    return getDefaultProfile()
  }

  const value = stored as Partial<UserProfile>

  return {
    userId: value.userId,
    avatarUrl: typeof value.avatarUrl === 'string' ? value.avatarUrl : '',
    nickName: typeof value.nickName === 'string' ? value.nickName : '',
    updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : Date.now(),
  }
}

export const saveUserProfile = (profile: Pick<UserProfile, 'avatarUrl' | 'nickName'>): UserProfile => {
  const nextProfile: UserProfile = {
    ...getUserProfile(),
    avatarUrl: profile.avatarUrl,
    nickName: profile.nickName,
    updatedAt: Date.now(),
  }

  wx.setStorageSync(PROFILE_KEY, nextProfile)
  runCloudTask(syncProfileToCloud(nextProfile))

  return nextProfile
}

export const getDrinkRecords = (includeDeleted = false): DrinkRecord[] => {
  const stored = wx.getStorageSync(RECORDS_KEY) as unknown

  if (!Array.isArray(stored)) {
    return []
  }

  const records = stored
    .filter(isRecord)
    .map((record) => ({
      ...record,
      syncStatus: record.syncStatus || 'local',
    }))

  return sortRecords(includeDeleted ? records : records.filter((record) => !record.deletedAt))
}

const saveDrinkRecords = (records: DrinkRecord[]): void => {
  wx.setStorageSync(RECORDS_KEY, sortRecords(records))
}

const replaceLocalSettings = (settings: UserSettings): void => {
  wx.setStorageSync(SETTINGS_KEY, settings)
}

const replaceLocalProfile = (profile: UserProfile): void => {
  wx.setStorageSync(PROFILE_KEY, profile)
}

const replaceLocalRecords = (records: DrinkRecord[]): void => {
  saveDrinkRecords(records)
}

export const getRecordsByDate = (date: string): DrinkRecord[] => (
  getDrinkRecords().filter((record) => record.date === date)
)

export const getNextCupIndex = (date: string, cupTarget: number): number => {
  const usedCupIndexes = getRecordsByDate(date)
    .map((record) => record.cupIndex)
    .filter((cupIndex): cupIndex is number => typeof cupIndex === 'number')

  for (let index = 0; index < cupTarget; index += 1) {
    if (!usedCupIndexes.includes(index)) {
      return index
    }
  }

  return usedCupIndexes.length
}

export const addDrinkRecord = (params: {
  date?: string
  time?: string
  volume?: number
  cupIndex?: number
}): DrinkRecord => {
  const date = params.date || getTodayDate()
  const time = params.time || getCurrentTime()
  const timestamp = createTimestamp(date, time)
  const now = Date.now()
  const settings = getUserSettings()
  const record: DrinkRecord = {
    id: `drink_${now}_${Math.random().toString(36).slice(2, 8)}`,
    date,
    time,
    volume: clampNumber(Number(params.volume || settings.defaultCupVolume), 1, 5000),
    cupIndex: params.cupIndex,
    timestamp,
    createdAt: now,
    updatedAt: now,
    syncStatus: 'local',
  }

  saveDrinkRecords([...getDrinkRecords(true), record])
  runCloudTask(syncRecordToCloud(record))

  return record
}

export const updateDrinkRecord = (
  id: string,
  updates: Pick<DrinkRecord, 'date' | 'time' | 'volume'> & Pick<Partial<DrinkRecord>, 'cupIndex'>
): DrinkRecord | undefined => {
  const allRecords = getDrinkRecords(true)
  const recordIndex = allRecords.findIndex((record) => record.id === id)

  if (recordIndex < 0) {
    return undefined
  }

  const current = allRecords[recordIndex]
  const updated: DrinkRecord = {
    ...current,
    date: updates.date,
    time: updates.time,
    volume: clampNumber(Number(updates.volume), 1, 5000),
    cupIndex: updates.cupIndex,
    timestamp: createTimestamp(updates.date, updates.time),
    updatedAt: Date.now(),
    syncStatus: current.syncStatus === 'synced' ? 'pending' : 'local',
  }

  allRecords[recordIndex] = updated
  saveDrinkRecords(allRecords)
  runCloudTask(syncRecordToCloud(updated))

  return updated
}

export const deleteDrinkRecord = (id: string): void => {
  const allRecords = getDrinkRecords(true).map((record) => {
    if (record.id !== id) {
      return record
    }

    return {
      ...record,
      deletedAt: Date.now(),
      updatedAt: Date.now(),
      syncStatus: 'deleted' as const,
    }
  })

  saveDrinkRecords(allRecords)
  const deletedRecord = allRecords.find((record) => record.id === id)
  if (deletedRecord) {
    runCloudTask(syncRecordToCloud(deletedRecord))
  }
}

export const getDailySummary = (date: string, settings = getUserSettings()): DailySummary => {
  const records = getRecordsByDate(date)
  const completedCups = records.length
  const totalVolume = records.reduce((total, record) => total + record.volume, 0)
  const cupProgress = settings.dailyCupTarget > 0 ? Math.min(completedCups / settings.dailyCupTarget, 1) : 0
  const volumeProgress = settings.dailyVolumeTarget > 0 ? Math.min(totalVolume / settings.dailyVolumeTarget, 1) : 0

  return {
    date,
    cupTarget: settings.dailyCupTarget,
    volumeTarget: settings.dailyVolumeTarget,
    records,
    completedCups,
    totalVolume,
    cupProgress: Math.round(cupProgress * 100),
    volumeProgress: Math.round(volumeProgress * 100),
    isCupTargetCompleted: completedCups >= settings.dailyCupTarget,
    isVolumeTargetCompleted: totalVolume >= settings.dailyVolumeTarget,
  }
}

export const initializeLocalData = (): void => {
  if (!wx.getStorageSync(SETTINGS_KEY)) {
    wx.setStorageSync(SETTINGS_KEY, getDefaultSettings())
  }

  if (!wx.getStorageSync(PROFILE_KEY)) {
    wx.setStorageSync(PROFILE_KEY, getDefaultProfile())
  }

  if (!Array.isArray(wx.getStorageSync(RECORDS_KEY))) {
    wx.setStorageSync(RECORDS_KEY, [])
  }
}

export const pushLocalDataToCloud = async (): Promise<boolean> => {
  const settings = getUserSettings()
  const profile = getUserProfile()
  const records = getDrinkRecords(true)
  const results = await Promise.all([
    syncSettingsToCloud(settings),
    syncProfileToCloud(profile),
    ...records.map((record) => syncRecordToCloud(record)),
  ])

  return results.every(Boolean)
}

export const pullCloudDataToLocal = async (): Promise<void> => {
  const [cloudSettings, cloudProfile, cloudRecords] = await Promise.all([
    fetchSettingsFromCloud(),
    fetchProfileFromCloud(),
    fetchRecordsFromCloud(),
  ])

  if (cloudSettings && cloudSettings.updatedAt > getUserSettings().updatedAt) {
    replaceLocalSettings(cloudSettings)
  }

  if (cloudProfile && cloudProfile.updatedAt > getUserProfile().updatedAt) {
    replaceLocalProfile(cloudProfile)
  }

  if (cloudRecords.length) {
    const merged = new Map<string, DrinkRecord>()

    getDrinkRecords(true).forEach((record) => {
      merged.set(record.id, record)
    })
    cloudRecords.forEach((record) => {
      const localRecord = merged.get(record.id)
      if (!localRecord || record.updatedAt > localRecord.updatedAt) {
        merged.set(record.id, record)
      }
    })
    replaceLocalRecords(Array.from(merged.values()))
  }
}

export const syncLocalDataWithCloud = async (): Promise<boolean> => {
  await pullCloudDataToLocal()

  return pushLocalDataToCloud()
}
