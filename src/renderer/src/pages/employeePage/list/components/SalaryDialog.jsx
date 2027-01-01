/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField
} from '@mui/material'
import EmployeeReportService from '@renderer/services/employeeReportService'
import { angka } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const MONEY = [
  ['basic_salary', 'Gaji Pokok'],
  ['meal_allowance', 'Uang Makan (per hari)'],
  ['transport_allowance', 'Uang Transport (per hari)']
]
const TEXT = [
  ['alias_name', 'Alias (nama di slip)'],
  ['bank_name', 'Bank'],
  ['bank_account_number', 'Nomor Rekening'],
  ['bank_account_name', 'Nama Pemilik Rekening']
]
const BANKS = ['BCA', 'BNI', 'BRI', 'MANDIRI', 'BSI', 'CIMB', 'PERMATA', 'DANAMON']

const SalaryDialog = ({ guid, onClose }) => {
  const service = EmployeeReportService()
  const notify = useNotify()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, loading } = useReport(
    async () => {
      const employee = (await service.getEmployee(guid))?.data
      let setting = {}
      try {
        setting = (await service.getPayrollSetting(guid))?.data || {}
      } catch (error) {
        // Belum pernah diatur: mulai dari kosong. Galat lain jangan sampai menimpa data.
        if (error?.response?.status !== 404) throw error
      }
      setForm({
        ...Object.fromEntries(MONEY.map(([key]) => [key, Number(setting[key]) || 0])),
        ...Object.fromEntries(TEXT.map(([key]) => [key, setting[key] || '']))
      })
      return employee
    },
    [guid],
    { errorText: 'Gagal mengambil data gaji' }
  )

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const save = async () => {
    setBusy(true)
    try {
      await service.savePayrollSetting(guid, { ...form, user_id: data?.user_id })
      notify.success('Data gaji diperbarui')
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan data gaji')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={() => !busy && onClose()} fullWidth maxWidth="sm">
      <DialogTitle>Gaji & Rekening {data?.employee_name}</DialogTitle>
      <DialogContent dividers>
        {loading || !form ? (
          <Box display="flex" justifyContent="center" py={5}>
            {loading ? <CircularProgress /> : 'Data tidak dapat dimuat'}
          </Box>
        ) : (
          <Stack gap={2}>
            {MONEY.map(([key, label]) => (
              <TextField
                key={key}
                label={label}
                value={`Rp ${angka(form[key])}`}
                onChange={(e) => set(key, Number(e.target.value.replace(/\D/g, '')))}
              />
            ))}
            {TEXT.map(([key, label]) =>
              key === 'bank_name' ? (
                <Autocomplete
                  key={key}
                  freeSolo
                  options={BANKS}
                  inputValue={form.bank_name}
                  onInputChange={(_e, v) => set('bank_name', v)}
                  renderInput={(params) => <TextField {...params} label={label} />}
                />
              ) : (
                <TextField
                  key={key}
                  label={label}
                  value={form[key]}
                  onChange={(e) => set(key, e.target.value)}
                />
              )
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="contained" onClick={save} disabled={busy || loading || !form || !data}>
          {busy ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default SalaryDialog
