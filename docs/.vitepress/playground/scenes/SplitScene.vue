<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { useTemplateRef } from 'vue'
import { usePlaygroundI18n } from '../composables/usePlaygroundI18n'
import PanePair from './instruments/PanePair.vue'

const { t } = usePlaygroundI18n()
const workspace = useTemplateRef<HTMLElement>('workspace')
const { width } = useElementSize(workspace)
</script>
<template>
  <div
    ref="workspace"
    class="stage workspace select-none"
  >
    <PanePair
      :axis="width < 540 ? 'y' : 'x'"
      :initial="0.3"
      :min="0.2"
      :max="0.5"
      :label="t('splitMain')"
    >
      <template #default="{ percent, pixels }">
        <div class="pane">
          <strong>
            {{ t('splitFiles') }}
            <small>{{ percent }}% · {{ pixels }} px</small>
          </strong>
          <div class="files">
            <code
              v-for="file in ['pan.ts', 'index.ts', 'theme.css']"
              :key="file"
            >
              {{ file }}
            </code>
          </div>
        </div>
      </template>
      <template #second>
        <PanePair
          axis="y"
          :initial="2 / 3"
          :min="0.35"
          :max="0.75"
          :label="t('splitCode')"
        >
          <template #default="{ percent, pixels }">
            <div class="pane editor">
              <strong>
                {{ t('splitEditor') }}
                <small>{{ percent }}% · {{ pixels }} px</small>
              </strong>
              <pre><b>const</b> pan = createPan({
  axis: <em>'x'</em>,
  shouldLockAxis: <b>true</b>
})

<b>export default</b> pan</pre>
            </div>
          </template>
          <template #second>
            <div class="pane">
              <strong>{{ t('splitConsole') }}</strong>
              <code>✓ pan.ts</code>
            </div>
          </template>
        </PanePair>
      </template>
    </PanePair>
  </div>
</template>
<style scoped>
.workspace {
  height: clamp(430px, 55vh, 570px);
  background: var(--canvas);
  font-size: 13px;
  container-type: inline-size;
}
.pane {
  padding: 12px;
  height: 100%;
  overflow: auto;
}
.editor {
  background: var(--vp-c-bg);
}
strong {
  display: flex;
  gap: 5px;
  justify-content: space-between;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
small {
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.files {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
code,
em {
  color: var(--reference);
}
.files code:first-child,
b {
  color: var(--accent);
}
pre {
  font-size: 13px;
  margin: 0;
  line-height: 1.75;
}
@container (max-width:539px) {
  .files {
    flex-direction: row;
    gap: 12px;
    flex-wrap: wrap;
  }
  .pane {
    padding: 6px 10px;
  }
  strong {
    margin-bottom: 3px;
  }
}
</style>
