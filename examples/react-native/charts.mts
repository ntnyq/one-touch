import type { analyze } from './history.ts'
import type { Metric } from './series.ts'

type Analysis = ReturnType<typeof analyze>
const labels: Record<Metric, string> = {
  fps: 'FPS',
  p95: 'P95 · ms',
  max: 'Max · ms',
  slowPercent: 'Slow · %',
  blockedFps: 'Blocked FPS',
  changesPerSecond: 'Position changes / s',
}

function escape(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function chart(report: Analysis, trend: Analysis['trend'][number]) {
  const { metric, min, max, last, recentMedian } = trend
  const range = max - min
  const dots = report.points.map((point, index) => {
    const value = point.values[metric] ?? 0
    const x =
      report.points.length === 1
        ? 160
        : 12 + (296 * index) / (report.points.length - 1)
    const y = range === 0 ? 52 : 92 - (80 * (value - min)) / range
    const label = escape(
      `${point.started} · ${point.build} · ${value.toFixed(2)}`,
    )

    return {
      x,
      y,
      label,
      selected: point.started === report.settings.started,
    }
  })
  const line = dots.map(dot => `${dot.x},${dot.y}`).join(' ')
  const markers = dots
    .map(
      ({ x, y, label, selected }) =>
        `<circle cx="${x}" cy="${y}" r="${selected ? 5 : 3}" fill="${selected ? '#b24c11' : '#12695a'}"><title>${label}</title></circle>`,
    )
    .join('')

  return `<article><b>${labels[metric]}</b><strong>${last.toFixed(2)}</strong>
 <svg viewBox="0 0 320 104" role="img" aria-label="${labels[metric]}"><polyline points="${line}" fill="none" stroke="#12695a" stroke-width="2"/>${markers}</svg>
 <small>Min ${min.toFixed(2)} · Max ${max.toFixed(2)} · Recent median ${recentMedian.toFixed(2)}</small></article>`
}

function section(report: Analysis) {
  const { settings: s, points, calibration, trend } = report
  const rows = points
    .map(
      point =>
        `<tr><td>${escape(point.started)}</td><td>${escape(point.build)}</td>${trend.map(t => `<td>${point.values[t.metric]?.toFixed(2)}</td>`).join('')}</tr>`,
    )
    .join('')
  const title = escape(
    [
      report.name,
      s.device,
      s.platform,
      s.version,
      s.scenario,
      `${s.hz} Hz`,
    ].join(' · '),
  )

  return `<section><h2>${title}</h2>
 <p>${escape(report.outcome ?? '')} · ${s.rounds} rounds · Warm-up ${s.warmup ? 'on' : 'off'} · ${s.development ? 'Development' : 'Release'}</p>
 <p>Reference ${escape(s.build)} · ${calibration.count} calibration batches · ${points.length} measurements</p>
 <div>${trend.map(t => chart(report, t)).join('')}</div>
 <details><summary>Builds and measurements</summary><table><thead><tr><th>Started</th><th>Build</th>${trend.map(t => `<th>${labels[t.metric]}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></details></section>`
}

export function charts(reports: Analysis[]) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>OneTouch · Native performance</title><style>
 body{max-width:1120px;margin:4% auto;padding:0 20px;background:#f4f7f5;color:#183a38;font:16px/1.5 system-ui;font-variant-numeric:tabular-nums}
 h1,h2{line-height:1.2;overflow-wrap:anywhere}section{margin:36px 0;border-top:1px solid #c7d7cf}div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr));gap:16px}
 article{background:white;border-radius:14px;padding:18px}strong{float:right;color:#12695a}svg{display:block;width:100%;margin:12px 0}summary{cursor:pointer;margin:16px 0}details{overflow:auto}table{border-collapse:collapse;width:100%}th,td{padding:8px;border-bottom:1px solid #c7d7cf;text-align:left;white-space:nowrap}
 </style></head><body><h1>OneTouch · Native performance</h1>
 <p>Chronological batches · Orange marks the reference · Recent median uses up to five batches</p>
 ${reports.map(section).join('') || '<p>No pinned baselines.</p>'}</body></html>`
}
