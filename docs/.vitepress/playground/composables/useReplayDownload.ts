import { refAutoReset, useObjectUrl } from '@vueuse/core'
import { nextTick } from 'vue'
import type { ComputedRef } from 'vue'
import { generateReplayTest } from '../../../../examples/vanilla/inspect.ts'
import { version } from '../../../../packages/one-touch/package.json'
import type { ReplayResult } from '../types/inspector'

export function useReplayDownload(replay: ComputedRef<ReplayResult>) {
  // Give the browser one second to start the download before releasing the blob.
  const downloadBlob = refAutoReset<Blob | undefined>(undefined, 1000)
  const downloadUrl = useObjectUrl(downloadBlob)

  /**
   * Save local analysis without uploading contact coordinates.
   */
  async function downloadReplay(asTest: boolean) {
    const content = asTest
      ? generateReplayTest(replay.value)
      : JSON.stringify({
          ...replay.value,
          build: version,
        })

    downloadBlob.value = new Blob([content])
    await nextTick()

    if (downloadUrl.value !== undefined) {
      const downloadLink = document.createElement('a')

      downloadLink.download = asTest ? 'gesture.test.ts' : 'gesture.json'
      downloadLink.href = downloadUrl.value
      downloadLink.click()
    }
  }

  return downloadReplay
}
