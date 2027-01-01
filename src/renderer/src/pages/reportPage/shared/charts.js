import { angka, rupiah } from '@renderer/utils/format'

export const shortMoney = (v) =>
  v >= 1000000
    ? `${(v / 1000000).toFixed(1)} jt`
    : v >= 1000
      ? `${(v / 1000).toFixed(0)} rb`
      : `${v}`

const COLORS = [
  '#2563eb',
  '#16a34a',
  '#f59e0b',
  '#7c3aed',
  '#ec4899',
  '#0891b2',
  '#ea580c',
  '#64748b'
]

const base = (theme, type) => ({
  chart: {
    type,
    fontFamily: 'inherit',
    foreColor: theme.palette.text.secondary,
    background: 'transparent',
    toolbar: { show: false }
  },
  theme: { mode: theme.palette.mode },
  grid: { borderColor: theme.palette.divider, strokeDashArray: 4 }
})

export const donut = (theme, labels, series, format = rupiah) => ({
  type: 'donut',
  series,
  empty: !series.some((v) => v > 0),
  options: {
    ...base(theme, 'donut'),
    labels,
    colors: COLORS,
    stroke: { show: false },
    legend: { position: 'bottom' },
    tooltip: { y: { formatter: format } }
  }
})

export const bars = (
  theme,
  categories,
  series,
  { money = true, horizontal = false, distributed = false, colors = COLORS } = {}
) => {
  const format = money ? rupiah : angka
  return {
    type: 'bar',
    series,
    empty: categories.length === 0,
    options: {
      ...base(theme, 'bar'),
      colors,
      plotOptions: { bar: { horizontal, distributed, borderRadius: 4, columnWidth: '55%' } },
      dataLabels: { enabled: false },
      legend: { show: series.length > 1, position: 'top' },
      xaxis: {
        categories,
        labels: horizontal && money ? { formatter: shortMoney } : { rotate: -45 }
      },
      yaxis: horizontal
        ? {}
        : { labels: { formatter: money ? shortMoney : (v) => angka(Math.round(v)) } },
      tooltip: { theme: theme.palette.mode, y: { formatter: format } }
    }
  }
}
