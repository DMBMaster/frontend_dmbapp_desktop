import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Stack, TextField } from '@mui/material'
import PoultryService from '@renderer/services/poultryService'
import PageShell from '@renderer/components/shared/PageShell'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import { useNotify } from '@renderer/utils/useNotify'
import { angka, outletId, tanggal } from '@renderer/utils/format'

const FarmChickInPage = () => {
  const navigate = useNavigate()
  const service = PoultryService()
  const notify = useNotify()
  const [date, setDate] = useState('')
  const [population, setPopulation] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState(false)

  const ask = (e) => {
    e.preventDefault()
    if (!outletId()) return notify.warning('Pilih outlet terlebih dahulu')
    if (!date || !(Number(population) >= 1)) {
      return notify.warning('Isi tanggal mulai dan populasi awal')
    }
    setConfirm(true)
  }

  const submit = async () => {
    setSaving(true)
    try {
      await service.createFlock({ start_date: date, initial_population: Number(population) })
      notify.success('Pendaftaran batch baru berhasil disimpan')
      navigate('/farm/flocks-history')
    } catch (error) {
      notify.error(error, 'Gagal menyimpan data')
      setSaving(false)
      setConfirm(false)
    }
  }

  return (
    <PageShell title="Chick In (Batch Baru)">
      <Stack component="form" onSubmit={ask} gap={2} maxWidth={420}>
        <TextField
          type="date"
          label="Tanggal Mulai"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          type="number"
          label="Populasi Awal (Ekor)"
          value={population}
          onChange={(e) => setPopulation(e.target.value)}
        />
        <Button type="submit" variant="contained">
          Simpan Data
        </Button>
      </Stack>
      {confirm && (
        <ConfirmDialog
          title="Chick In"
          text={`Daftarkan batch baru mulai ${tanggal(date)} dengan ${angka(population)} ekor?`}
          loading={saving}
          onConfirm={submit}
          onClose={() => setConfirm(false)}
        />
      )}
    </PageShell>
  )
}

export default FarmChickInPage
