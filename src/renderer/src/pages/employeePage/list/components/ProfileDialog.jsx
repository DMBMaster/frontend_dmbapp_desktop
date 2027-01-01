/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  TextField,
  Typography
} from '@mui/material'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const DATE_KEYS = ['date_of_birth', 'start_working', 'end_of_work_period']
const DEFAULTS = {
  gender: 'L',
  nationality: 'WNI',
  identity_type: 'KTP',
  martial_status: 'Belum Menikah',
  religion: 'Islam',
  blood_type: 'O',
  employment_status: 'Karyawan Tetap'
}
const SECTIONS = [
  [
    'Data Personal',
    [
      ['employee_name', 'Nama Lengkap'],
      [
        'gender',
        'Jenis Kelamin',
        [
          ['L', 'Laki-laki'],
          ['P', 'Perempuan']
        ]
      ],
      ['phone', 'Telepon'],
      ['email', 'Email'],
      ['nationality', 'Kewarganegaraan', ['WNI', 'WNA']],
      ['identity_type', 'Jenis Identitas', ['KTP', 'SIM', 'Paspor']],
      ['identity_number', 'Nomor Identitas'],
      ['place_of_birth', 'Tempat Lahir'],
      ['date_of_birth', 'Tanggal Lahir'],
      ['martial_status', 'Status Pernikahan', ['Belum Menikah', 'Menikah', 'Cerai']],
      ['religion', 'Agama', ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu']],
      ['blood_type', 'Golongan Darah', ['A', 'B', 'AB', 'O']]
    ]
  ],
  [
    'Alamat & Kontak Darurat',
    [
      ['address_identity', 'Alamat Sesuai Identitas'],
      ['city', 'Kota'],
      ['province', 'Provinsi'],
      ['address', 'Alamat Domisili'],
      ['city_domisili', 'Kota Domisili'],
      ['province_domisili', 'Provinsi Domisili'],
      ['name_emergency_contact', 'Nama Kontak Darurat'],
      ['phone_emergency_contact', 'Telepon Kontak Darurat']
    ]
  ],
  [
    'Kepegawaian',
    [
      ['last_education_level', 'Pendidikan Terakhir'],
      ['last_institution', 'Institusi Terakhir'],
      ['start_working', 'Mulai Bekerja'],
      ['end_of_work_period', 'Akhir Masa Kerja'],
      [
        'employment_status',
        'Status Karyawan',
        ['Karyawan Tetap', 'Kontrak', 'Probation', 'Magang']
      ],
      ['rank', 'Pangkat / Level'],
      ['organization', 'Organisasi / Divisi'],
      ['npwp_number', 'Nomor NPWP'],
      ['bpjs_employment_number', 'BPJS Ketenagakerjaan'],
      ['bpjs_number', 'BPJS Kesehatan']
    ]
  ]
]

const toForm = (detail) => {
  const form = {}
  SECTIONS.forEach(([, fields]) =>
    fields.forEach(([key]) => {
      const value = detail[key] || DEFAULTS[key] || ''
      form[key] = DATE_KEYS.includes(key) ? String(value).substring(0, 10) : value
    })
  )
  form.email = detail.email || detail.user_data?.email || ''
  form.address = detail.address || detail.address_domisili || ''
  form.allowed_outlets = Array.isArray(detail.allowed_outlets) ? detail.allowed_outlets : []
  return form
}

const ProfileDialog = ({ guid, onClose, onSaved }) => {
  const service = EmployeeReportService()
  const notify = useNotify()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  const { loading } = useReport(
    async () => {
      const detail = (await service.getEmployee(guid))?.data
      if (!detail) throw new Error('Data pegawai kosong')
      setForm(toForm(detail))
      return detail
    },
    [guid],
    { errorText: 'Gagal memuat data pegawai' }
  )

  const save = async () => {
    const payload = { ...form }
    DATE_KEYS.forEach((key) => !payload[key] && delete payload[key])
    setBusy(true)
    try {
      await service.updateEmployee(guid, payload)
      notify.success('Data pegawai diperbarui')
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal memperbarui data pegawai')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={() => !busy && onClose()} fullWidth maxWidth="md">
      <DialogTitle>Data Personal & Kepegawaian</DialogTitle>
      <DialogContent dividers>
        {loading || !form ? (
          <Box display="flex" justifyContent="center" py={5}>
            {loading ? <CircularProgress /> : 'Data tidak dapat dimuat'}
          </Box>
        ) : (
          <Grid container spacing={2}>
            {SECTIONS.map(([title, fields]) => [
              <Grid key={title} size={12}>
                <Typography variant="h6">{title}</Typography>
              </Grid>,
              ...fields.map(([key, label, options]) => {
                // Nilai lama yang tidak ada di daftar tetap ditampilkan supaya tidak hilang
                const list = options?.map((o) => (Array.isArray(o) ? o : [o, o]))
                if (list && form[key] && !list.some(([id]) => id === form[key])) {
                  list.push([form[key], form[key]])
                }
                return (
                  <Grid key={key} size={{ xs: 12, sm: 6, md: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label={label}
                      select={Boolean(list)}
                      type={DATE_KEYS.includes(key) ? 'date' : 'text'}
                      value={form[key]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                      slotProps={{ inputLabel: { shrink: true } }}
                    >
                      {list?.map(([id, text]) => (
                        <MenuItem key={id} value={id}>
                          {text}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                )
              })
            ])}
          </Grid>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" onClick={save} disabled={busy || loading || !form}>
          {busy ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ProfileDialog
