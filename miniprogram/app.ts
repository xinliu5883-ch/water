import { initCloud } from './utils/cloud'
import { initializeLocalData, syncLocalDataWithCloud } from './utils/storage'

App<IAppOption>({
  globalData: {},
  onLaunch() {
    initializeLocalData()
    initCloud()
    syncLocalDataWithCloud().catch((error) => {
      console.warn('启动云同步失败', error)
    })
  },
})
