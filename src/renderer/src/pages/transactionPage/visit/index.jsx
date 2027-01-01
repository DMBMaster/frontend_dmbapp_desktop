import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Autocomplete, Button, TextField } from '@mui/material'
import { IconCalendarEvent } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import TradeService from '@renderer/services/tradeService'
import { outletId } from '@renderer/utils/format'
import MapButton from './MapButton'

export const VisitPage = () => {
  const navigate = useNavigate()
  const service = TradeService()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [employees, setEmployees] = useState([])
  const [filter, setFilter] = useState({ start: '', end: '', employee: null })
  const [applied, setApplied] = useState(filter)

  useEffect(() => {
    service.getEmployees().then(setEmployees).catch(console.warn)
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await service.getVisits({
          p: page,
          ps: pageSize,
          outlet_id: outletId(),
          ...(applied.start && { start_date: applied.start }),
          ...(applied.end && { end_date: applied.end }),
          ...(applied.employee && { user_id: applied.employee.user_id })
        })
        setRows(res.data || [])
        setTotal(res.meta?.totalCount || res.data?.length || 0)
      } catch (error) {
        console.error('Gagal memuat kunjungan:', error)
        setRows([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [page, pageSize, applied])

  const dateField = (key, label) => (
    <TextField
      size="small"
      type="date"
      label={label}
      value={filter[key]}
      onChange={(e) => setFilter((p) => ({ ...p, [key]: e.target.value }))}
      InputLabelProps={{ shrink: true }}
    />
  )

  const columns = [
    { label: 'Nama', render: (r) => r.user_detail?.full_name || '-' },
    { label: 'Pelanggan', render: (r) => r.customer_detail?.full_name || '-' },
    {
      label: 'Kunjungan',
      render: (r) => (r.created_at ? new Date(r.created_at).toLocaleString('id-ID') : '-')
    },
    { label: 'Lokasi', align: 'center', render: (r) => <MapButton lat={r.lat} long={r.long} /> },
    { label: 'Alamat', render: (r) => r.customer_detail?.address || '-' }
  ]

  return (
    <PageShell
      title="Kunjungan Marketing"
      toolbar={
        <>
          {dateField('start', 'Tanggal Mulai')}
          {dateField('end', 'Tanggal Akhir')}
          <Autocomplete
            size="small"
            options={employees}
            value={filter.employee}
            getOptionLabel={(o) => o.employee_name || ''}
            isOptionEqualToValue={(a, b) => a.guid === b.guid}
            onChange={(_e, value) => setFilter((p) => ({ ...p, employee: value }))}
            sx={{ minWidth: 240 }}
            renderInput={(params) => <TextField {...params} label="Pilih Karyawan" />}
          />
          <Button
            variant="outlined"
            onClick={() => {
              setPage(1)
              setApplied(filter)
            }}
          >
            Terapkan
          </Button>
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconCalendarEvent size={16} />}
          onClick={() => navigate('/transaction/visit/schedule')}
        >
          Jadwal Kunjungan
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Belum ada data kunjungan"
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />
    </PageShell>
  )
}
