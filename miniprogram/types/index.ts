export const DEFAULT_DAILY_CUP_TARGET = 4
export const DEFAULT_CUP_VOLUME = 250

export type SyncStatus = 'local' | 'pending' | 'synced' | 'deleted'

export interface DrinkRecord {
  id: string
  userId?: string
  date: string
  time: string
  volume: number
  cupIndex?: number
  timestamp: number
  createdAt: number
  updatedAt: number
  deletedAt?: number
  syncStatus: SyncStatus
}

export interface UserSettings {
  userId?: string
  dailyCupTarget: number
  defaultCupVolume: number
  dailyVolumeTarget: number
  updatedAt: number
}

export interface UserProfile {
  userId?: string
  avatarUrl: string
  nickName: string
  updatedAt: number
}

export interface DailySummary {
  date: string
  cupTarget: number
  volumeTarget: number
  records: DrinkRecord[]
  completedCups: number
  totalVolume: number
  cupProgress: number
  volumeProgress: number
  isCupTargetCompleted: boolean
  isVolumeTargetCompleted: boolean
}

export interface CupSlot {
  index: number
  label: string
  completed: boolean
  recordId: string
  time: string
  volume: number
}

export interface RecordEditorSaveDetail {
  id: string
  date: string
  time: string
  volume: number
  cupIndex: number
}
