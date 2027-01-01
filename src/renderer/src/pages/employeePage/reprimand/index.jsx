import { useState } from 'react'
import { Alert, TextField } from '@mui/material'
import { useDebounce } from '@uidotdev/usehooks'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { tanggal } from '@renderer/utils/format'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const ReprimandPage = () => {
  const service = EmployeeReportService()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const keyword = useDebounce(search.trim(), 500)

  const { data, loading } = useReport(
    () => service.getReprimands({ p: page, ps: pageSize, ...(keyword ? { search: keyword } : {}) }),
    [page, pageSize, keyword],
    { errorText: 'Gagal memuat surat peringatan' }
  )
  const rows = data?.data || []

  return (
    <PageShell
      title="Data Surat Peringatan"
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
      <Alert severity="info" sx={{ mb: 2 }}>
        Halaman ini hanya untuk melihat. Tombol tambah, ubah, cetak, dan hapus di web belum
        berfungsi untuk surat peringatan, sehingga tidak dibuat di sini.
      </Alert>
      <DataTable
        columns={[
          { label: 'Nama', key: 'employee_name' },
          { label: 'Tipe', key: 'reprimand_level' },
          { label: 'Alasan', key: 'reason' },
          { label: 'Tanggal Efektif', render: (r) => tanggal(r.issue_date) },
          { label: 'Tanggal Selesai', render: (r) => tanggal(r.resolved_date) }
        ]}
        rows={rows}
        loading={loading}
        empty="Belum ada data surat peringatan"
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

export default ReprimandPage
