import { CLOUD_ENV_ID, uploadAvatarToCloud } from '../../utils/cloud'
import {
  getDailySummary,
  getDrinkRecords,
  getUserProfile,
  getUserSettings,
  saveUserProfile,
  syncLocalDataWithCloud,
} from '../../utils/storage'
import { getTodayDate } from '../../utils/date'

type AvatarEvent = WechatMiniprogram.CustomEvent<{ avatarUrl: string }>
type InputEvent = WechatMiniprogram.CustomEvent<{ value: string }>

Component({
  data: {
    avatarUrl: '',
    nickName: '',
    todayCups: 0,
    todayVolume: 0,
    totalDays: 0,
    cloudEnvId: CLOUD_ENV_ID,
    cloudStatus: '已配置，等待同步',
    syncing: false,
    avatarUploading: false,
  },
  lifetimes: {
    attached() {
      this.loadProfile()
    },
  },
  pageLifetimes: {
    show() {
      this.loadProfile()
    },
  },
  methods: {
    loadProfile() {
      const profile = getUserProfile()
      const settings = getUserSettings()
      const todaySummary = getDailySummary(getTodayDate(), settings)
      const totalDays = new Set(getDrinkRecords().map((record) => record.date)).size

      this.setData({
        avatarUrl: profile.avatarUrl,
        nickName: profile.nickName,
        todayCups: todaySummary.completedCups,
        todayVolume: todaySummary.totalVolume,
        totalDays,
      })
    },
    persistProfile(avatarUrl: string, nickName: string) {
      saveUserProfile({
        avatarUrl,
        nickName,
      })
      this.setData({
        avatarUrl,
        nickName,
      })
    },
    onChooseAvatar(event: AvatarEvent) {
      const tempAvatarUrl = event.detail.avatarUrl

      this.setData({
        avatarUploading: true,
      })
      uploadAvatarToCloud(tempAvatarUrl)
        .then((fileId) => {
          this.persistProfile(fileId || tempAvatarUrl, this.data.nickName)
        })
        .finally(() => {
          this.setData({
            avatarUploading: false,
          })
        })
    },
    onNicknameInput(event: InputEvent) {
      this.persistProfile(this.data.avatarUrl, event.detail.value)
    },
    onSyncCloud() {
      this.setData({
        syncing: true,
        cloudStatus: '同步中',
      })
      syncLocalDataWithCloud()
        .then((success) => {
          this.setData({
            syncing: false,
            cloudStatus: success ? '同步完成' : '部分同步失败',
          })
          this.loadProfile()
        })
        .catch(() => {
          this.setData({
            syncing: false,
            cloudStatus: '同步失败，请检查云开发配置',
          })
        })
    },
  },
})
