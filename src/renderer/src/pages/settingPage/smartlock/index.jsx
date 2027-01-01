import { useState } from 'react'
import { TextField } from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import SettingService from '@renderer/services/settingService'
import { outletId } from '@renderer/utils/format'
import { ReloadButton } from '@renderer/pages/reportPage/shared/components'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const mask = (pin) => {
  const text = String(pin || '')
  return text.slice(0, 3) + '*'.repeat(Math.max(0, text.length - 3))
}

const SmartLockLogPage = () => {
  const service = SettingService()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const { data, loading, reload } = useReport(
    () => service.getSmartLockPins({ p: page, ps: pageSize, outlet_id: outletId() }),
    [page, pageSize],
    { errorText: 'Gagal memuat log smart lock' }
  )

  const all = data?.data || []
  const q = search.trim().toLowerCase()
  const rows = all.filter(
    (r) => !q || `${r.name || ''} ${r.request_name || ''}`.toLowerCase().includes(q)
  )

  return (
    <PageShell
      title="Log Smart Lock"
      toolbar={
        <TextField
          size="small"
          placeholder="Cari nama di halaman ini"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      }
      actions={<ReloadButton onClick={reload} loading={loading} />}
    >
      <DataTable
        columns={[
          { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
          { label: 'Pin', render: (r) => mask(r.code) },
          { label: 'Nama', render: (r) => r.name || '-' },
          { label: 'Nomor Kamar', render: (r) => r.rooms?.room_no || '-' },
          { label: 'Nama Tamu', render: (r) => r.customer_name || '-' },
          { label: 'Nomor HP Tamu', render: (r) => r.phone_number || '-' },
          { label: 'Expired', render: (r) => r.time_expired || '-' },
          { label: 'Dibuat', render: (r) => r.created_at || '-' }
        ]}
        rows={rows}
        loading={loading}
        pagination={{
          page,
          pageSize,
          total: data?.meta?.totalCount ?? all.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />
    </PageShell>
  )
}

export default SmartLockLogPage
