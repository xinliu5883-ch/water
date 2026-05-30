import { CupSlot, DailySummary, DrinkRecord, RecordEditorSaveDetail, UserSettings } from '../../types/index'
import { formatDisplayDate, getCurrentTime, getTodayDate } from '../../utils/date'
import {
  addDrinkRecord,
  deleteDrinkRecord,
  getDailySummary,
  getNextCupIndex,
  getUserSettings,
  updateDrinkRecord,
} from '../../utils/storage'

type CupTapEvent = WechatMiniprogram.CustomEvent<{ index: number }>
type SaveEvent = WechatMiniprogram.CustomEvent<RecordEditorSaveDetail>
type DeleteEvent = WechatMiniprogram.CustomEvent<{ id: string }>

const buildCupSlots = (summary: DailySummary): CupSlot[] => {
  const slots: CupSlot[] = []

  for (let index = 0; index < summary.cupTarget; index += 1) {
    const record = summary.records.find((item) => item.cupIndex === index)
    slots.push({
      index,
      label: `第${index + 1}杯`,
      completed: Boolean(record),
      recordId: record ? record.id : '',
      time: record ? record.time : '',
      volume: record ? record.volume : 0,
    })
  }

  return slots
}

const emptySettings = getUserSettings()
const emptySummary = getDailySummary(getTodayDate(), emptySettings)

Component({
  data: {
    today: getTodayDate(),
    todayLabel: formatDisplayDate(getTodayDate()),
    settings: emptySettings,
    summary: emptySummary,
    cupSlots: buildCupSlots(emptySummary),
    records: [] as DrinkRecord[],
    editorVisible: false,
    editorTitle: '记录喝水',
    editorRecordId: '',
    editorDate: getTodayDate(),
    editorTime: getCurrentTime(),
    editorVolume: emptySettings.defaultCupVolume,
    editorCupIndex: 0,
  },
  lifetimes: {
    attached() {
      this.loadPage()
    },
  },
  pageLifetimes: {
    show() {
      this.loadPage()
    },
  },
  methods: {
    loadPage() {
      const settings = getUserSettings()
      const today = getTodayDate()
      const summary = getDailySummary(today, settings)

      this.setData({
        today,
        todayLabel: formatDisplayDate(today),
        settings,
        summary,
        cupSlots: buildCupSlots(summary),
        records: summary.records,
      })
    },
    onCupTap(event: CupTapEvent) {
      const cupIndex = event.detail.index
      const record = this.data.summary.records.find((item) => item.cupIndex === cupIndex)

      if (record) {
        this.openEditor(record)
        return
      }

      addDrinkRecord({
        date: this.data.today,
        cupIndex,
        volume: (this.data.settings as UserSettings).defaultCupVolume,
      })
      this.loadPage()
      wx.showToast({
        title: '已记录',
        icon: 'success',
      })
    },
    onAddRecord() {
      const settings = this.data.settings as UserSettings
      this.setData({
        editorVisible: true,
        editorTitle: '补记喝水',
        editorRecordId: '',
        editorDate: this.data.today,
        editorTime: getCurrentTime(),
        editorVolume: settings.defaultCupVolume,
        editorCupIndex: getNextCupIndex(this.data.today, settings.dailyCupTarget),
      })
    },
    onEditRecord(event: WechatMiniprogram.BaseEvent) {
      const dataset = event.currentTarget.dataset as { id?: string }
      const record = this.data.summary.records.find((item) => item.id === dataset.id)

      if (record) {
        this.openEditor(record)
      }
    },
    openEditor(record: DrinkRecord) {
      this.setData({
        editorVisible: true,
        editorTitle: `修改第${typeof record.cupIndex === 'number' ? record.cupIndex + 1 : this.data.summary.records.length}杯`,
        editorRecordId: record.id,
        editorDate: record.date,
        editorTime: record.time,
        editorVolume: record.volume,
        editorCupIndex: typeof record.cupIndex === 'number' ? record.cupIndex : 0,
      })
    },
    onEditorClose() {
      this.setData({
        editorVisible: false,
      })
    },
    onEditorSave(event: SaveEvent) {
      const detail = event.detail

      if (detail.id) {
        updateDrinkRecord(detail.id, {
          date: detail.date,
          time: detail.time,
          volume: detail.volume,
          cupIndex: detail.cupIndex,
        })
      } else {
        addDrinkRecord({
          date: detail.date,
          time: detail.time,
          volume: detail.volume,
          cupIndex: detail.cupIndex,
        })
      }

      this.setData({
        editorVisible: false,
      })
      this.loadPage()
    },
    onEditorDelete(event: DeleteEvent) {
      const id = event.detail.id

      wx.showModal({
        title: '删除记录',
        content: '确定删除这次喝水记录吗？',
        success: (result) => {
          if (!result.confirm) {
            return
          }

          deleteDrinkRecord(id)
          this.setData({
            editorVisible: false,
          })
          this.loadPage()
        },
      })
    },
  },
})
