import { useState } from 'react'
import { Stack, TextField } from '@mui/material'
import { useDebounce } from '@uidotdev/usehooks'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import PhotoThumb from '@renderer/components/shared/PhotoThumb'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { useConfigStore } from '@renderer/store/configProvider'
import { outletId } from '@renderer/utils/format'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const ActivityPage = () => {
  const service = EmployeeReportService()
  const apiUrl = useConfigStore((s) => s.config?.API_URL || '')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const keyword = useDebounce(search.trim(), 500)

  const { data, loading } = useReport(
    () =>
      service.getActivities({
        p: page,
        ps: pageSize,
        outlet_id: outletId(),
        ...(keyword ? { search: keyword } : {})
      }),
    [page, pageSize, keyword],
    { errorText: 'Gagal memuat aktivitas karyawan' }
  )
  const rows = data?.data || []

  const photos = (attachment) =>
    String(attachment || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((path) => (path.startsWith('http') ? path : `${apiUrl}${path}`))

  return (
    <PageShell
      title="Aktivitas Karyawan"
      toolbar={
        <TextField
          size="small"
          placeholder="Cari"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      }
    >
      <DataTable
        columns={[
          { label: 'Karyawan', key: 'employee_name' },
          { label: 'Deskripsi', key: 'description' },
          {
            label: 'Foto',
            render: (r) => (
              <Stack direction="row" gap={0.75} flexWrap="wrap">
                {photos(r.attachment).map((src) => (
                  <PhotoThumb key={src} src={src} />
                ))}
              </Stack>
            )
          },
          { label: 'Waktu', render: (r) => new Date(r.created_at).toLocaleString('id-ID') }
        ]}
        rows={rows}
        loading={loading}
        empty="Belum ada data aktivitas"
        pagination={{
          page,
          pageSize,
          total: Number(data?.meta?.totalCount) || rows.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
      />
    </PageShell>
  )
}

export default ActivityPage
