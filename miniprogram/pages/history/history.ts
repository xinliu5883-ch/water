import { DrinkRecord, RecordEditorSaveDetail, UserSettings } from '../../types/index'
import { formatDisplayDate, formatWeekday, getCurrentTime, getTodayDate } from '../../utils/date'
import {
  addDrinkRecord,
  deleteDrinkRecord,
  getDailySummary,
  getNextCupIndex,
  getUserSettings,
  updateDrinkRecord,
} from '../../utils/storage'

type DateChangeEvent = WechatMiniprogram.CustomEvent<{ value: string }>
type SaveEvent = WechatMiniprogram.CustomEvent<RecordEditorSaveDetail>
type DeleteEvent = WechatMiniprogram.CustomEvent<{ id: string }>

const initialSettings = getUserSettings()
const initialSummary = getDailySummary(getTodayDate(), initialSettings)

Component({
  data: {
    selectedDate: getTodayDate(),
    selectedLabel: formatDisplayDate(getTodayDate()),
    selectedWeekday: formatWeekday(getTodayDate()),
    settings: initialSettings,
    summary: initialSummary,
    records: [] as DrinkRecord[],
    editorVisible: false,
    editorTitle: '补记喝水',
    editorRecordId: '',
    editorDate: getTodayDate(),
    editorTime: getCurrentTime(),
    editorVolume: initialSettings.defaultCupVolume,
    editorCupIndex: 0,
  },
  lifetimes: {
    attached() {
      this.loadDate(this.data.selectedDate)
    },
  },
  pageLifetimes: {
    show() {
      this.loadDate(this.data.selectedDate)
    },
  },
  methods: {
    loadDate(date: string) {
      const settings = getUserSettings()
      const summary = getDailySummary(date, settings)

      this.setData({
        selectedDate: date,
        selectedLabel: formatDisplayDate(date),
        selectedWeekday: formatWeekday(date),
        settings,
        summary,
        records: summary.records,
      })
    },
    onDateChange(event: DateChangeEvent) {
      this.loadDate(event.detail.value)
    },
    onAddRecord() {
      const settings = this.data.settings as UserSettings

      this.setData({
        editorVisible: true,
        editorTitle: '补记喝水',
        editorRecordId: '',
        editorDate: this.data.selectedDate,
        editorTime: getCurrentTime(),
        editorVolume: settings.defaultCupVolume,
        editorCupIndex: getNextCupIndex(this.data.selectedDate, settings.dailyCupTarget),
      })
    },
    onEditRecord(event: WechatMiniprogram.BaseEvent) {
      const dataset = event.currentTarget.dataset as { id?: string }
      const record = this.data.records.find((item) => item.id === dataset.id)

      if (!record) {
        return
      }

      this.setData({
        editorVisible: true,
        editorTitle: `修改${record.time}记录`,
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
      this.loadDate(this.data.selectedDate)
    },
    onEditorDelete(event: DeleteEvent) {
      wx.showModal({
        title: '删除记录',
        content: '确定删除这次喝水记录吗？',
        success: (result) => {
          if (!result.confirm) {
            return
          }

          deleteDrinkRecord(event.detail.id)
          this.setData({
            editorVisible: false,
          })
          this.loadDate(this.data.selectedDate)
        },
      })
    },
  },
})
