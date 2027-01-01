/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Tab,
  Tabs,
  TextField
} from '@mui/material'
import DataTable from '@renderer/components/shared/DataTable'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { rupiah, tanggal, today } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const STATUSES = ['Karyawan Tetap', 'Kontrak', 'Probation', 'Magang', 'Freelance']

const TABS = {
  career: {
    label: 'Riwayat Karir',
    addLabel: 'Tambah Riwayat',
    list: 'getCareers',
    create: 'createCareer',
    fields: [
      { key: 'effective_date', label: 'Tanggal Efektif', type: 'date' },
      { key: 'organization', label: 'Organisasi' },
      { key: 'rank', label: 'Pangkat' },
      { key: 'position', label: 'Jabatan' },
      { key: 'employment_status', label: 'Status Karyawan', options: STATUSES },
      { key: 'placement', label: 'Penempatan' }
    ],
    columns: [
      { label: 'Tanggal Efektif', render: (row) => tanggal(row.effective_date) },
      { label: 'Organisasi', key: 'organization' },
      { label: 'Pangkat', key: 'rank' },
      { label: 'Jabatan', key: 'position' },
      { label: 'Status', key: 'employment_status' },
      { label: 'Penempatan', key: 'placement' }
    ]
  },
  kasbon: {
    label: 'Kasbon',
    addLabel: 'Ajukan Kasbon',
    list: 'getCasbons',
    create: 'createCasbon',
    fields: [
      { key: 'document_number', label: 'Nomor Dokumen' },
      { key: 'kasbon_date', label: 'Tanggal Kasbon', type: 'date' },
      { key: 'amount', label: 'Jumlah', type: 'number' },
      { key: 'description', label: 'Keterangan' }
    ],
    columns: [
      { label: 'No. Dokumen', key: 'document_number' },
      { label: 'Tanggal', render: (row) => tanggal(row.kasbon_date) },
      { label: 'Keterangan', key: 'description' },
      { label: 'Jumlah', align: 'right', render: (row) => rupiah(row.amount) },
      { label: 'Sisa', align: 'right', render: (row) => rupiah(row.remaining_amount) },
      { label: 'Status', key: 'status' }
    ]
  }
}

const emptyForm = (fields) =>
  Object.fromEntries(fields.map((f) => [f.key, f.type === 'date' ? today() : '']))

const HistoryTab = ({ config, employee, canCreate }) => {
  const service = EmployeeReportService()
  const notify = useNotify()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading, reload } = useReport(
    async () => {
      const res = await service[config.list]({ employee_id: employee.guid })
      const rows = Array.isArray(res?.data) ? res.data : []
      // Jaga-jaga bila server mengabaikan filter employee_id
      return rows.filter((row) => !row.employee_id || row.employee_id === employee.guid)
    },
    [employee.guid],
    { initial: [], errorText: `Gagal memuat ${config.label.toLowerCase()}` }
  )

  const save = async () => {
    const empty = config.fields.find((f) => !String(form[f.key]).trim())
    if (empty) return notify.warning(`${empty.label} wajib diisi`)
    const payload = { ...form, employee_id: employee.guid }
    if ('amount' in payload) {
      payload.amount = Number(payload.amount)
      if (!(payload.amount > 0)) return notify.warning('Jumlah harus lebih dari 0')
    }
    setBusy(true)
    try {
      await service[config.create](payload)
      notify.success(`${config.label} tersimpan`)
      setForm(null)
      reload()
    } catch (error) {
      notify.error(error, `Gagal menyimpan ${config.label.toLowerCase()}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box>
      {canCreate && !form && (
        <Box display="flex" justifyContent="flex-end" mb={1}>
          <Button variant="contained" onClick={() => setForm(emptyForm(config.fields))}>
            {config.addLabel}
          </Button>
        </Box>
      )}
      {form && (
        <Grid container spacing={2} mb={2}>
          {config.fields.map((field) => (
            <Grid key={field.key} size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField
                fullWidth
                size="small"
                label={field.label}
                type={field.type || 'text'}
                select={Boolean(field.options)}
                value={form[field.key]}
                onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                slotProps={{ inputLabel: { shrink: true } }}
              >
                {field.options?.map((option) => (
                  <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          ))}
          <Grid size={12} display="flex" justifyContent="flex-end" gap={1}>
            <Button onClick={() => setForm(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="contained" onClick={save} disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </Grid>
        </Grid>
      )}
      <DataTable
        columns={config.columns}
        rows={data}
        loading={loading}
        rowKey={(row, index) => row.guid || row.id || index}
        empty={`Tidak ada data ${config.label.toLowerCase()}`}
      />
    </Box>
  )
}

const CareerDialog = ({ employee, canCreate, onClose }) => {
  const [tab, setTab] = useState('career')

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Karir & Kasbon - {employee.employee_name}</DialogTitle>
      <DialogContent dividers>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} sx={{ mb: 2 }}>
          {Object.entries(TABS).map(([key, config]) => (
            <Tab key={key} value={key} label={config.label} />
          ))}
        </Tabs>
        <HistoryTab key={tab} config={TABS[tab]} employee={employee} canCreate={canCreate} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tutup</Button>
      </DialogActions>
    </Dialog>
  )
}

export default CareerDialog
