import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Autocomplete,
  Button,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip
} from '@mui/material'
import { IconCheck, IconEye, IconPlus, IconSearch } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { errorMessage } from '@renderer/utils/format'
import DoStatus from './status'

const ALL = { guid: 'all', label: 'Semua Outlet' }

const outletOptions = () => {
  let stored = []
  try {
    stored = JSON.parse(localStorage.getItem('outlets') || '[]')
  } catch {
    stored = []
  }
  return [
    ALL,
    ...stored
      .map((item) => item.outlet || item)
      .filter((o) => o.guid || o.id)
      .map((o) => ({
        guid: String(o.guid || o.id),
        label: `${o.outlet_name || o.name || 'Outlet'}${o.id ? ` (#${o.id})` : ''}`
      }))
  ]
}

export const DeliveryOrderPage = () => {
  const navigate = useNavigate()
  const service = TradeService()
  const notifier = useNotifier()

  const [outlets] = useState(outletOptions)
  const [outlet, setOutlet] = useState(ALL)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [finishing, setFinishing] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await service.getDeliveryOrders({
        p: page,
        ps: pageSize,
        ...(outlet.guid !== 'all' && { outlet_id: outlet.guid }),
        ...(search && { search })
      })
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
      setRows(list)
      setTotal(list.length === 0 ? 0 : res?.meta?.totalCount || list.length)
    } catch (error) {
      console.error('Gagal memuat surat jalan:', error)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(load, 300)
    return () => clearTimeout(timer)
  }, [outlet, search, page, pageSize])

  const finish = async () => {
    try {
      await service.finishDeliveryOrder(finishing.guid)
      notifier.show({
        message: 'Sukses',
        description: 'Surat jalan diselesaikan',
        severity: 'success'
      })
      await load()
    } catch (error) {
      notifier.show({
        message: 'Gagal',
        description: errorMessage(error, 'Gagal menyelesaikan surat jalan'),
        severity: 'error'
      })
    }
    setFinishing(null)
  }

  const columns = [
    {
      label: 'Nama Faktur - No Faktur',
      render: (r) => `${r.invoice?.name || '-'} - ${r.invoice?.invoice_number || '-'}`
    },
    { label: 'Nomor Surat Jalan', key: 'no' },
    {
      label: 'Items',
      render: (r) =>
        r.delivery_order_product?.map((p, i) => <div key={i}>{p?.product_detail?.name}</div>)
    },
    { label: 'Alamat', key: 'address' },
    { label: 'Status', render: (r) => <DoStatus status={r.status} /> },
    {
      label: 'Aksi',
      align: 'center',
      render: (r) => (
        <Stack direction="row" justifyContent="center">
          <Tooltip title="Lihat">
            <IconButton size="small" onClick={() => navigate(`/transaction/do/detail/${r.guid}`)}>
              <IconEye size={16} />
            </IconButton>
          </Tooltip>
          {r.status !== '2' && r.status !== 'CANCEL' && (
            <Tooltip title="Selesai">
              <IconButton size="small" color="success" onClick={() => setFinishing(r)}>
                <IconCheck size={16} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      )
    }
  ]

  return (
    <PageShell
      title="Surat Jalan"
      toolbar={
        <>
          <Autocomplete
            disableClearable
            size="small"
            options={outlets}
            value={outlet}
            isOptionEqualToValue={(a, b) => a.guid === b.guid}
            onChange={(_e, value) => {
              setOutlet(value)
              setPage(1)
            }}
            sx={{ minWidth: 240 }}
            renderInput={(params) => <TextField {...params} label="Outlet" />}
          />
          <TextField
            size="small"
            placeholder="Cari No Surat Jalan / Faktur..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            sx={{ minWidth: 260 }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconSearch size={16} />
                </InputAdornment>
              )
            }}
          />
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={16} />}
          onClick={() => navigate('/transaction/do/create')}
        >
          Buat Surat Jalan
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        empty="Belum ada data Surat Jalan pada outlet ini."
        pagination={{ page, pageSize, total, onPage: setPage, onPageSize: setPageSize }}
      />
      {finishing && (
        <ConfirmDialog
          title="Selesaikan Surat Jalan?"
          text={`Surat jalan ${finishing.no} akan ditandai selesai.`}
          confirmLabel="Selesai"
          color="success"
          onConfirm={finish}
          onClose={() => setFinishing(null)}
        />
      )}
    </PageShell>
  )
}
