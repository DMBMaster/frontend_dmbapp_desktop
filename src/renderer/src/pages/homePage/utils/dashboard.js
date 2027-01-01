export const HOTEL_CATEGORIES = ['1', '21', '22', '25']

export const MONTH_KEYS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
]
export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des'
]

export const isHotelCategory = (id) => HOTEL_CATEGORIES.includes(String(id))

export const juta = (value) => `${(Number(value || 0) / 1000000).toFixed(1)}Jt`

// Bentuk data outlet berbeda antara hasil login dan user-service, disamakan di sini
export const normalizeOutlets = (raw) => {
  const list = Array.isArray(raw) ? raw : raw?.data || raw?.results || []
  const seen = new Set()
  return (Array.isArray(list) ? list : [])
    .map((item) => {
      const src = item?.outlet ?? item ?? {}
      return {
        id: src.guid || item?.guid,
        name: src.outlet_name || item?.outlet_name || src.name || item?.name,
        categoryId: src.category_id ?? item?.category_id ?? src.outletCategory?.id,
        categoryName: src.outletCategory?.category_name || src.category?.category_name || '',
        totalRooms: src.total_rooms ?? item?.total_rooms ?? 0
      }
    })
    .filter((o) => {
      if (!o.id || !o.name || seen.has(o.id)) return false
      seen.add(o.id)
      return true
    })
}

export const areaOptions = (theme, { color, categories, xTitle, labelMin = 500000 }) => ({
  chart: {
    type: 'area',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    foreColor: '#adb0bb',
    toolbar: { show: false },
    background: 'transparent'
  },
  colors: color,
  stroke: { curve: 'smooth', width: 3 },
  fill: {
    type: 'gradient',
    gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05, stops: [0, 90, 100] }
  },
  markers: { size: 0 },
  dataLabels: {
    enabled: true,
    formatter: (value) => (Number(value) > labelMin ? juta(value) : ''),
    style: { fontSize: '10px', fontWeight: 700 },
    offsetY: -10
  },
  legend: { show: true, position: 'top', horizontalAlign: 'left' },
  grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
  xaxis: {
    categories,
    axisBorder: { show: false },
    labels: { style: { fontSize: '11px' } },
    ...(xTitle ? { title: { text: xTitle } } : {})
  },
  yaxis: { labels: { formatter: juta } },
  tooltip: {
    theme: theme.palette.mode,
    shared: true,
    intersect: false,
    y: { formatter: (value) => `Rp ${Number(value || 0).toLocaleString('id-ID')}` }
  }
})

export const donutOptions = (theme, { labels, formatValue, totalText }) => ({
  chart: { type: 'donut', fontFamily: "'Plus Jakarta Sans', sans-serif", foreColor: '#adb0bb' },
  labels,
  colors: [
    theme.palette.primary.main,
    '#f59e0b',
    theme.palette.secondary.main,
    '#6366f1',
    '#ec4899',
    '#14b8a6',
    '#f97316',
    '#8b5cf6',
    '#06b6d4',
    '#84cc16',
    '#e11d48',
    '#0ea5e9',
    '#d946ef',
    '#fb923c',
    '#a3e635',
    '#4ade80'
  ],
  stroke: { show: false },
  legend: {
    position: 'bottom',
    fontSize: '12px',
    formatter: (name, opts) => {
      const series = opts.w.globals.series
      const total = series.reduce((a, b) => a + b, 0)
      return total > 0 ? `${((series[opts.seriesIndex] / total) * 100).toFixed(1)}% ${name}` : name
    }
  },
  dataLabels: {
    enabled: true,
    formatter: (val) => `${Number(val).toFixed(1)}%`,
    dropShadow: { enabled: false }
  },
  plotOptions: {
    pie: {
      donut: {
        size: '65%',
        labels: {
          show: true,
          value: { color: theme.palette.text.primary, fontWeight: 700, formatter: formatValue },
          total: {
            show: true,
            label: 'Total',
            color: theme.palette.text.secondary,
            formatter: totalText
          }
        }
      }
    }
  },
  tooltip: { y: { formatter: formatValue } }
})
