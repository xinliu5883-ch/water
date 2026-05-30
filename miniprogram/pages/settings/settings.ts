import { UserSettings } from '../../types/index'
import { getUserSettings, saveUserSettings } from '../../utils/storage'

type InputEvent = WechatMiniprogram.CustomEvent<{ value: string }>

Component({
  data: {
    dailyCupTarget: 4,
    defaultCupVolume: 250,
    dailyVolumeTarget: 1000,
  },
  lifetimes: {
    attached() {
      this.loadSettings()
    },
  },
  pageLifetimes: {
    show() {
      this.loadSettings()
    },
  },
  methods: {
    loadSettings() {
      const settings = getUserSettings()
      this.applySettings(settings)
    },
    applySettings(settings: UserSettings) {
      this.setData({
        dailyCupTarget: settings.dailyCupTarget,
        defaultCupVolume: settings.defaultCupVolume,
        dailyVolumeTarget: settings.dailyVolumeTarget,
      })
    },
    updateDraft(dailyCupTarget: number, defaultCupVolume: number) {
      const safeCupTarget = Math.min(Math.max(dailyCupTarget, 1), 12)
      const safeVolume = Math.min(Math.max(defaultCupVolume, 50), 2000)

      this.setData({
        dailyCupTarget: safeCupTarget,
        defaultCupVolume: safeVolume,
        dailyVolumeTarget: safeCupTarget * safeVolume,
      })
    },
    onCupInput(event: InputEvent) {
      const nextValue = Number(event.detail.value)
      this.updateDraft(nextValue || 1, this.data.defaultCupVolume)
    },
    onVolumeInput(event: InputEvent) {
      const nextValue = Number(event.detail.value)
      this.updateDraft(this.data.dailyCupTarget, nextValue || 50)
    },
    onCupMinus() {
      this.updateDraft(this.data.dailyCupTarget - 1, this.data.defaultCupVolume)
    },
    onCupPlus() {
      this.updateDraft(this.data.dailyCupTarget + 1, this.data.defaultCupVolume)
    },
    onVolumeMinus() {
      this.updateDraft(this.data.dailyCupTarget, this.data.defaultCupVolume - 50)
    },
    onVolumePlus() {
      this.updateDraft(this.data.dailyCupTarget, this.data.defaultCupVolume + 50)
    },
    onSave() {
      const settings = saveUserSettings({
        dailyCupTarget: this.data.dailyCupTarget,
        defaultCupVolume: this.data.defaultCupVolume,
      })
      this.applySettings(settings)
      wx.showToast({
        title: '已保存',
        icon: 'success',
      })
    },
  },
})
