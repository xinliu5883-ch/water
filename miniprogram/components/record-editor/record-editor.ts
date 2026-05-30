type ValueChangeEvent = WechatMiniprogram.CustomEvent<{ value: string }>

Component({
  properties: {
    visible: {
      type: Boolean,
      value: false,
    },
    title: {
      type: String,
      value: '记录喝水',
    },
    recordId: {
      type: String,
      value: '',
    },
    date: {
      type: String,
      value: '',
    },
    time: {
      type: String,
      value: '',
      observer(value: string) {
        this.setData({
          localTime: value,
        })
      },
    },
    volume: {
      type: Number,
      value: 250,
      observer(value: number) {
        this.setData({
          localVolume: String(value),
        })
      },
    },
    cupIndex: {
      type: Number,
      value: 0,
    },
  },
  data: {
    localTime: '',
    localVolume: '250',
  },
  methods: {
    noop() {
      return
    },
    onClose() {
      this.triggerEvent('close')
    },
    onTimeChange(event: ValueChangeEvent) {
      this.setData({
        localTime: event.detail.value,
      })
    },
    onVolumeInput(event: ValueChangeEvent) {
      this.setData({
        localVolume: event.detail.value,
      })
    },
    onSave() {
      const volume = Number(this.data.localVolume)

      if (!this.data.localTime) {
        wx.showToast({
          title: '请选择时间',
          icon: 'none',
        })
        return
      }

      if (!volume || volume <= 0) {
        wx.showToast({
          title: '请输入容量',
          icon: 'none',
        })
        return
      }

      this.triggerEvent('save', {
        id: this.data.recordId,
        date: this.data.date,
        time: this.data.localTime,
        volume,
        cupIndex: this.data.cupIndex,
      })
    },
    onDelete() {
      this.triggerEvent('delete', {
        id: this.data.recordId,
      })
    },
  },
})
