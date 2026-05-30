import { DrinkRecord, UserProfile, UserSettings } from '../types/index'

export const CLOUD_ENV_ID = 'cloud1-d9gs9rlvb508e8960'

const COLLECTIONS = {
  records: 'drink_records',
  settings: 'user_settings',
  profile: 'user_profile',
}

let cloudReady = false

interface CloudDocument {
  _id?: string | number
  [key: string]: unknown
}

interface CloudDrinkRecord extends DrinkRecord {
  recordId: string
}

interface CloudUserSettings extends UserSettings {
  singleton: 'settings'
}

interface CloudUserProfile extends UserProfile {
  singleton: 'profile'
}

export const initCloud = (): boolean => {
  if (!wx.cloud) {
    console.warn('当前基础库不支持云开发')
    return false
  }

  if (!cloudReady) {
    wx.cloud.init({
      env: CLOUD_ENV_ID,
      traceUser: true,
    })
    cloudReady = true
  }

  return true
}

const getDb = (): DB.Database | undefined => {
  if (!initCloud()) {
    return undefined
  }

  return wx.cloud.database({
    env: CLOUD_ENV_ID,
  })
}

const upsertByField = async (
  collectionName: string,
  fieldName: string,
  fieldValue: string,
  data: Record<string, unknown>
): Promise<boolean> => {
  const db = getDb()

  if (!db) {
    return false
  }

  const collection = db.collection(collectionName)
  const queryResult = await collection
    .where({
      [fieldName]: fieldValue,
    })
    .limit(1)
    .get()
  const found = queryResult.data[0] as CloudDocument | undefined
  const payload = {
    ...data,
    cloudUpdatedAt: Date.now(),
  }

  if (found && found._id) {
    await collection.doc(found._id).update({
      data: payload,
    })
  } else {
    await collection.add({
      data: payload,
    })
  }

  return true
}

export const syncSettingsToCloud = async (settings: UserSettings): Promise<boolean> => {
  try {
    const data: CloudUserSettings = {
      ...settings,
      singleton: 'settings',
    }

    return await upsertByField(COLLECTIONS.settings, 'singleton', 'settings', { ...data })
  } catch (error) {
    console.warn('同步设置到云端失败', error)
    return false
  }
}

export const syncProfileToCloud = async (profile: UserProfile): Promise<boolean> => {
  try {
    const data: CloudUserProfile = {
      ...profile,
      singleton: 'profile',
    }

    return await upsertByField(COLLECTIONS.profile, 'singleton', 'profile', { ...data })
  } catch (error) {
    console.warn('同步资料到云端失败', error)
    return false
  }
}

export const syncRecordToCloud = async (record: DrinkRecord): Promise<boolean> => {
  try {
    const data: CloudDrinkRecord = {
      ...record,
      recordId: record.id,
    }

    return await upsertByField(COLLECTIONS.records, 'recordId', record.id, { ...data })
  } catch (error) {
    console.warn('同步喝水记录到云端失败', error)
    return false
  }
}

export const fetchSettingsFromCloud = async (): Promise<UserSettings | undefined> => {
  try {
    const db = getDb()

    if (!db) {
      return undefined
    }

    const result = await db.collection(COLLECTIONS.settings)
      .where({
        singleton: 'settings',
      })
      .limit(1)
      .get()
    const doc = result.data[0] as Partial<CloudUserSettings> | undefined

    if (!doc || typeof doc.dailyCupTarget !== 'number' || typeof doc.defaultCupVolume !== 'number') {
      return undefined
    }

    return {
      userId: doc.userId,
      dailyCupTarget: doc.dailyCupTarget,
      defaultCupVolume: doc.defaultCupVolume,
      dailyVolumeTarget: typeof doc.dailyVolumeTarget === 'number'
        ? doc.dailyVolumeTarget
        : doc.dailyCupTarget * doc.defaultCupVolume,
      updatedAt: typeof doc.updatedAt === 'number' ? doc.updatedAt : Date.now(),
    }
  } catch (error) {
    console.warn('从云端读取设置失败', error)
    return undefined
  }
}

export const fetchProfileFromCloud = async (): Promise<UserProfile | undefined> => {
  try {
    const db = getDb()

    if (!db) {
      return undefined
    }

    const result = await db.collection(COLLECTIONS.profile)
      .where({
        singleton: 'profile',
      })
      .limit(1)
      .get()
    const doc = result.data[0] as Partial<CloudUserProfile> | undefined

    if (!doc) {
      return undefined
    }

    return {
      userId: doc.userId,
      avatarUrl: typeof doc.avatarUrl === 'string' ? doc.avatarUrl : '',
      nickName: typeof doc.nickName === 'string' ? doc.nickName : '',
      updatedAt: typeof doc.updatedAt === 'number' ? doc.updatedAt : Date.now(),
    }
  } catch (error) {
    console.warn('从云端读取资料失败', error)
    return undefined
  }
}

export const fetchRecordsFromCloud = async (): Promise<DrinkRecord[]> => {
  try {
    const db = getDb()

    if (!db) {
      return []
    }

    const result = await db.collection(COLLECTIONS.records)
      .orderBy('timestamp', 'asc')
      .limit(200)
      .get()

    return result.data
      .map((doc) => doc as Partial<CloudDrinkRecord>)
      .filter((doc): doc is CloudDrinkRecord => (
        typeof doc.recordId === 'string' &&
        typeof doc.date === 'string' &&
        typeof doc.time === 'string' &&
        typeof doc.volume === 'number' &&
        typeof doc.timestamp === 'number' &&
        typeof doc.createdAt === 'number' &&
        typeof doc.updatedAt === 'number'
      ))
      .map((doc) => ({
        id: doc.recordId,
        userId: doc.userId,
        date: doc.date,
        time: doc.time,
        volume: doc.volume,
        cupIndex: doc.cupIndex,
        timestamp: doc.timestamp,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
        deletedAt: doc.deletedAt,
        syncStatus: doc.deletedAt ? 'deleted' : 'synced',
      }))
  } catch (error) {
    console.warn('从云端读取喝水记录失败', error)
    return []
  }
}

export const uploadAvatarToCloud = async (tempFilePath: string): Promise<string | undefined> => {
  try {
    if (!initCloud()) {
      return undefined
    }

    const extensionMatch = tempFilePath.match(/\.([a-zA-Z0-9]+)(?:\?|$)/)
    const extension = extensionMatch ? extensionMatch[1] : 'jpg'
    const result = await wx.cloud.uploadFile({
      cloudPath: `avatars/avatar_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${extension}`,
      filePath: tempFilePath,
    })

    return result.fileID
  } catch (error) {
    console.warn('上传头像到云存储失败', error)
    return undefined
  }
}
