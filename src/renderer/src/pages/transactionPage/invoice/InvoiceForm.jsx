/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import PageShell from '@renderer/components/shared/PageShell'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { angka, errorMessage, outletId, today } from '@renderer/utils/format'

const emptyLine = () => ({ key: crypto.randomUUID(), guid: '', no: '', total: 0 })

const emptyForm = () => ({
  number: '',
  name: '',
  date: today(),
  due_date: '',
  status: 'WAITING_PAYMENT',
  customer_id: '',
  billTo: '',
  billPhone: '',
  billEmail: '',
  billAddress: '',
  discountType: '',
  discountValue: 0,
  vatValue: 0,
  cicilan: '',
  notes: ''
})

const Total = ({ label, value, bold }) => (
  <Stack direction="row" justifyContent="space-between">
    <Typography fontWeight={bold ? 800 : 400}>{label}</Typography>
    <Typography fontWeight={bold ? 800 : 600}>{value}</Typography>
  </Stack>
)

const InvoiceForm = ({ guid }) => {
  const isEdit = Boolean(guid)
  const navigate = useNavigate()
  const service = TradeService()
  const notifier = useNotifier()

  const [form, setForm] = useState(emptyForm)
  const [lines, setLines] = useState([emptyLine()])
  const [transactions, setTransactions] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const field = (key) => ({ value: form[key], onChange: (e) => set({ [key]: e.target.value }) })
  const notify = (description, severity) =>
    notifier.show({ message: 'Faktur', description, severity })

  useEffect(() => {
    service.getInvoiceableTransactions().then(setTransactions).catch(console.warn)
    service.getCustomers().then(setCustomers).catch(console.warn)

    if (!isEdit) {
      service
        .generateInvoiceNumber()
        .then((number) => number && set({ number }))
        .catch(console.warn)
      return
    }

    service
      .getInvoiceDetail(guid)
      .then((data) => {
        const subtotal = Number(data.sum_sub_total || 0)
        const tax = Number(data.sum_tax || 0)
        set({
          number: data.invoice_number || '',
          name: data.name || '',
          date: String(data.transaction_date || '').slice(0, 10),
          due_date: String(data.due_date || '').slice(0, 10),
          status: data.status,
          customer_id: data.customer_id || '',
          billTo: data.to_company_name || '',
          billPhone: data.to_company_phone || '',
          billEmail: data.to_company_email || '',
          billAddress: data.to_company_address || '',
          discountType: data.discount_type || '',
          discountValue: Number(data.discount_nominal || 0),
          vatValue: subtotal && tax ? Math.round((tax / subtotal) * 100) : 0,
          notes: data.notes || ''
        })
        const existing = (data.transaction || []).map((trx) => ({
          key: trx.guid,
          guid: trx.guid,
          no: trx.transaction_no,
          total: Number(trx.grand_total || 0)
        }))
        setLines(existing.length ? existing : [emptyLine()])
      })
      .catch((error) => notify(errorMessage(error, 'Gagal memuat faktur'), 'error'))
      .finally(() => setLoading(false))
  }, [guid])

  const subtotal = lines.reduce((sum, l) => sum + Number(l.total || 0), 0)
  const vat = (subtotal * Number(form.vatValue || 0)) / 100
  const discountValue = Number(form.discountValue || 0)
  const discount =
    form.discountType === 'percentage' ? (subtotal * discountValue) / 100 : discountValue
  const grandTotal = Math.max(subtotal + vat - discount, 0)

  const customer = customers.find((c) => c.id === form.customer_id) || null
  const chooseCustomer = (_e, value) =>
    set({
      customer_id: value?.id || '',
      billTo: value?.full_name || '',
      billPhone: value?.phone || '',
      billEmail: value?.email || '',
      billAddress: value?.city || ''
    })

  const chooseTransaction = (index, trx) =>
    setLines((prev) =>
      prev.map((line, i) =>
        i === index
          ? {
              ...line,
              guid: trx?.guid || '',
              no: trx?.transaction_no || '',
              total: Number(trx?.grand_total || 0)
            }
          : line
      )
    )

  const ready =
    form.name &&
    form.billTo &&
    form.billPhone &&
    form.number &&
    form.date &&
    form.due_date &&
    form.status &&
    lines.length > 0 &&
    lines.every((l) => l.guid)

  const submit = async () => {
    setSaving(true)
    const payload = {
      name: form.name,
      status: form.status,
      outlet_id: outletId(),
      invoice_number: form.number,
      transaction_date: form.date,
      from_company_name: localStorage.getItem('outletName'),
      from_company_address: localStorage.getItem('outletAddress') || '',
      from_company_phone: localStorage.getItem('outletPhone'),
      from_company_email: localStorage.getItem('outletEmail') || '',
      to_company_name: form.billTo,
      to_company_address: form.billAddress,
      to_company_phone: form.billPhone,
      to_company_email: form.billEmail,
      due_date: form.due_date,
      notes: form.notes,
      transaction_guid: lines.map((l) => l.guid),
      receipt: null,
      type: 'select_invoice',
      type_data: isEdit || form.customer_id ? 'customer' : 'manual',
      discount_type: form.discountType || 'percentage',
      discount_nominal: discountValue,
      customer_id: form.customer_id || null
    }

    try {
      if (isEdit) {
        await service.updateInvoice(guid, payload)
      } else {
        const res = await service.createInvoice(payload)
        const id = res?.data?.guid || res?.guid || res?.data?.id || res?.id
        if (form.cicilan) {
          try {
            await service.createInvoiceInstalment(id, form.cicilan)
          } catch (error) {
            // Faktur sudah tersimpan; jangan biarkan form dikirim ulang
            notify(
              `Faktur tersimpan, tetapi cicilan gagal dibuat: ${errorMessage(error, 'error')}`,
              'warning'
            )
            navigate('/transaction/invoice')
            return
          }
        }
      }
      notify(isEdit ? 'Faktur berhasil diperbarui' : 'Faktur berhasil dibuat', 'success')
      navigate('/transaction/invoice')
    } catch (error) {
      notify(errorMessage(error, 'Gagal menyimpan faktur'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const lockIfCustomer = (value) => ({ readOnly: Boolean(customer && value) })

  return (
    <PageShell title={isEdit ? 'Edit Faktur' : 'Buat Faktur'}>
      {loading ? (
        <Box textAlign="center" py={6}>
          <CircularProgress />
        </Box>
      ) : (
        <Stack spacing={2.5}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth label="No Faktur" {...field('number')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField fullWidth label="Nama Faktur" {...field('name')} />
            </Grid>
            {[
              ['date', 'Tanggal Faktur'],
              ['due_date', 'Due Date']
            ].map(([key, label]) => (
              <Grid key={key} size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  type="date"
                  label={label}
                  InputLabelProps={{ shrink: true }}
                  {...field(key)}
                />
              </Grid>
            ))}
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField select fullWidth label="Status Faktur" {...field('status')}>
                <MenuItem value="WAITING_PAYMENT">Belum Bayar</MenuItem>
                <MenuItem value="PAID">Sudah Bayar</MenuItem>
              </TextField>
            </Grid>
          </Grid>

          <Divider />
          <Grid container spacing={2}>
            <Grid size={12}>
              <Autocomplete
                options={customers}
                value={customer}
                getOptionLabel={(o) => o.full_name || ''}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                onChange={chooseCustomer}
                renderOption={(props, o) => (
                  <li {...props} key={o.id}>
                    {o.full_name}
                  </li>
                )}
                renderInput={(params) => <TextField {...params} label="Pilih Pelanggan" />}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Bill To"
                InputProps={{ readOnly: Boolean(customer) }}
                {...field('billTo')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Bill Phone"
                InputProps={lockIfCustomer(customer?.phone)}
                {...field('billPhone')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Bill Email"
                InputProps={lockIfCustomer(customer?.email)}
                {...field('billEmail')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Bill Address"
                InputProps={lockIfCustomer(customer?.city)}
                {...field('billAddress')}
              />
            </Grid>
          </Grid>

          <Box>
            <Stack direction="row" justifyContent="space-between" mb={1}>
              <Typography fontWeight={700}>Transaksi Details</Typography>
              <Button
                size="small"
                startIcon={<IconPlus size={16} />}
                onClick={() => setLines((p) => [...p, emptyLine()])}
              >
                Tambah Transaksi
              </Button>
            </Stack>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Transaksi</TableCell>
                  <TableCell align="right" width={180}>
                    Total
                  </TableCell>
                  <TableCell align="center" width={70}>
                    Aksi
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lines.map((line, index) => (
                  <TableRow key={line.key}>
                    <TableCell>
                      <Autocomplete
                        size="small"
                        options={transactions.filter(
                          (t) => !lines.some((l, i) => i !== index && l.guid === t.guid)
                        )}
                        value={
                          line.guid
                            ? {
                                guid: line.guid,
                                transaction_no: line.no,
                                grand_total: line.total
                              }
                            : null
                        }
                        getOptionLabel={(t) =>
                          `${t.transaction_no} Total : ${angka(t.grand_total)}`
                        }
                        isOptionEqualToValue={(a, b) => a.guid === b.guid}
                        onChange={(_e, value) => chooseTransaction(index, value)}
                        renderInput={(params) => <TextField {...params} placeholder="Pilih SO" />}
                      />
                    </TableCell>
                    <TableCell align="right">{angka(line.total)}</TableCell>
                    <TableCell align="center">
                      {index !== 0 && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setLines((p) => p.filter((_, i) => i !== index))}
                        >
                          <IconTrash size={16} />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    select
                    fullWidth
                    label="Tipe Diskon"
                    value={form.discountType}
                    onChange={(e) => set({ discountType: e.target.value, discountValue: 0 })}
                  >
                    <MenuItem value="nominal">Nominal</MenuItem>
                    <MenuItem value="percentage">Percentage</MenuItem>
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Nilai Diskon"
                    value={form.discountValue}
                    onChange={(e) => {
                      const value = e.target.value
                      set({
                        discountValue:
                          form.discountType === 'percentage' && Number(value) > 100 ? 100 : value
                      })
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField select fullWidth label="PPN" {...field('vatValue')}>
                    <MenuItem value={0}>Tidak ada PPN</MenuItem>
                    <MenuItem value={10}>10%</MenuItem>
                    <MenuItem value={11}>11%</MenuItem>
                  </TextField>
                </Grid>
                {!isEdit && (
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField select fullWidth label="Pembayaran Cicilan?" {...field('cicilan')}>
                      <MenuItem value="">Tidak</MenuItem>
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <MenuItem key={n} value={n}>
                          {n}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                )}
                <Grid size={12}>
                  <TextField fullWidth multiline rows={3} label="Catatan" {...field('notes')} />
                </Grid>
              </Grid>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Stack spacing={1}>
                <Total label="Sub Total:" value={angka(subtotal)} />
                <Total
                  label="Diskon:"
                  value={`${angka(discountValue)}${form.discountType === 'percentage' ? '%' : ''}`}
                />
                <Total label="PPN:" value={angka(vat)} />
                <Divider />
                <Total label="Grand Total:" value={angka(grandTotal)} bold />
              </Stack>
            </Grid>
          </Grid>

          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button color="inherit" onClick={() => navigate('/transaction/invoice')}>
              Batal
            </Button>
            <Button variant="contained" disabled={!ready || saving} onClick={submit}>
              {isEdit ? 'Simpan Perubahan' : 'Buat Faktur'}
            </Button>
          </Stack>
        </Stack>
      )}
    </PageShell>
  )
}

export default InvoiceForm
