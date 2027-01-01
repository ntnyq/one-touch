<script setup lang="ts">
import type { TouchPoint } from 'one-touch/core'

defineProps<{ paths: Map<number, TouchPoint[]> }>()
const colors = ['var(--accent)', 'var(--reference)', 'var(--copper)']
</script>
<template>
  <rect
    width="960"
    height="500"
    fill="var(--canvas)"
  />
  <g
    fill="none"
    stroke="var(--grid)"
    stroke-width="2"
  >
    <circle
      v-for="r in [76, 152, 228]"
      :key="r"
      cx="480"
      cy="250"
      :r="r"
    />
    <path
      d="M0 250H960M480 0V500"
      stroke-dasharray="6 9"
    />
  </g>
  <g
    v-for="([id, path], i) in paths"
    :key="id"
    :style="{ color: colors[i % colors.length] }"
  >
    <polyline
      :points="path.map(p => [p.x, p.y].join(',')).join(' ')"
      fill="none"
      stroke="currentColor"
      stroke-width="7"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <g
      v-for="p in path.slice(-1)"
      :key="p.id"
      :transform="'translate(' + p.x + ' ' + p.y + ')'"
    >
      <circle
        :r="42 + 24 * (p.pressure ?? 0)"
        fill="currentColor"
        opacity=".14"
      />
      <circle
        r="30"
        fill="currentColor"
      />
      <text
        fill="var(--vp-c-bg)"
        text-anchor="middle"
        font-size="30"
        font-weight="bold"
        y="10"
      >
        {{ i + 1 }}
      </text>
    </g>
  </g>
</template>
