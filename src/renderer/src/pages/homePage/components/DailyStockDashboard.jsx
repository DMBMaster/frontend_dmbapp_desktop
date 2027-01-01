import { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import { Box, Chip, TextField, Typography } from '@mui/material'
import { DashboardCard } from './DashboardCard'
import DataTable from '@renderer/components/shared/DataTable'
import DashboardWidgetService from '@renderer/services/dashboardWidgetService'
import { outletId } from '@renderer/utils/format'

const typeChip = (type, category) => {
  if (category === 'opname') return <Chip label="Opname" color="warning" size="small" />
  if (type === 'in') return <Chip label="Masuk" color="success" size="small" />
  if (type === 'out') return <Chip label="Keluar" color="error" size="small" />
  return <Chip label={type || category || '-'} size="small" />
}

const columns = [
  { label: 'Waktu', render: (t) => dayjs(t.created_at).format('HH:mm') },
  { label: 'No Faktur', render: (t) => t.no_facture || '-' },
  { label: 'Tipe', render: (t) => typeChip(t.transaction_type, t.category) },
  {
    label: 'Item Produk & Qty',
    render: (t) =>
      t.items?.length
        ? t.items.map((item, i) => (
            <Typography key={i} variant="body2">
              • {item.product?.name_product || 'Item'} ({item.qty}{' '}
              {item.productSatuan?.satuan?.name_satuan || ''})
            </Typography>
          ))
        : '-'
  },
  { label: 'Catatan', render: (t) => t.notes || '-' }
]

export const DailyStockDashboard = () => {
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const service = DashboardWidgetService()

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      try {
        const data = await service.getStockTransactions({
          outlet_id: outletId(),
          start_date: date,
          end_date: date,
          ps: 100
        })
        if (active) setRows(data)
      } catch (error) {
        console.error('Gagal memuat aktivitas stok:', error)
        if (active) setRows([])
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

  return (
    <DashboardCard
      title="Aktivitas Stok Harian (Produk)"
      subtitle="Pantau pergerakan stok (Barang Masuk, Keluar, Opname) dari daftar Produk Anda."
      action={
        <TextField
          type="date"
          size="small"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      }
    >
      <Box maxHeight={400} overflow="auto">
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          empty="Tidak ada aktivitas stok produk pada tanggal ini"
        />
      </Box>
    </DashboardCard>
  )
}
