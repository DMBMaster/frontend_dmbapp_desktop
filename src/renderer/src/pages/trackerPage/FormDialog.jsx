/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField
} from '@mui/material'
import { useNotify } from '@renderer/utils/useNotify'

// Dialog isian sederhana: fields = [{ key, label, type, options: [[value, label]], required }]
const FormDialog = ({
  title,
  fields,
  initial = {},
  success,
  validate,
  onSubmit,
  onClose,
  onDone,
  extra
}) => {
  const notify = useNotify()
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.key, initial[f.key] ?? '']))
  )
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const missing = fields.find((f) => f.required && !String(values[f.key]).trim())
    if (missing) return notify.warning(`${missing.label} wajib diisi`)
    // Isian kosong tidak dikirim
    const body = Object.fromEntries(
      fields
        .filter((f) => values[f.key] !== '')
        .map((f) => [f.key, f.type === 'number' ? Number(values[f.key]) : values[f.key]])
    )
    const invalid = validate?.(body)
    if (invalid) return notify.warning(invalid)
    setSaving(true)
    try {
      await onSubmit(body)
      notify.success(success)
      onDone?.()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan')
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={submit}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent dividers>
          <Stack gap={2}>
            {fields.map((f) => (
              <TextField
                key={f.key}
                size="small"
                select={Boolean(f.options)}
                type={f.options ? undefined : f.type}
                multiline={f.type === 'multiline'}
                rows={f.type === 'multiline' ? 3 : undefined}
                label={f.required ? `${f.label} *` : f.label}
                value={values[f.key]}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                slotProps={
                  f.type === 'datetime-local' ? { inputLabel: { shrink: true } } : undefined
                }
              >
                {f.options?.map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            ))}
            {extra}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default FormDialog
