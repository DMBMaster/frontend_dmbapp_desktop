import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'
import { IconTrash, IconUpload } from '@tabler/icons-react'
import { useDropzone } from 'react-dropzone'
import PageShell from '@renderer/components/shared/PageShell'
import { useNotifier } from '@renderer/components/core/NotificationProvider'
import TradeService from '@renderer/services/tradeService'
import { errorMessage } from '@renderer/utils/format'

export const CreateReturnPage = () => {
  const navigate = useNavigate()
  const service = TradeService()
  const notifier = useNotifier()

  const [search, setSearch] = useState('')
  const [options, setOptions] = useState([])
  const [products, setProducts] = useState([])
  const [transaction, setTransaction] = useState(null)
  const [items, setItems] = useState([])
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState(null)

  useEffect(() => {
    service.getProductsV2().then(setProducts).catch(console.warn)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      service
        .searchTransactions(search ? { search } : {})
        .then(setOptions)
        .catch(() => setOptions([]))
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'image/*': [], 'application/pdf': [] },
    multiple: false,
    onDrop: async (files) => {
      if (!files[0]) return
      try {
        const url = await service.uploadReceipt(files[0])
        if (url) setFile({ name: files[0].name, url })
      } catch (error) {
        notifier.show({
          message: 'Gagal',
          description: errorMessage(error, 'Gagal mengupload lampiran'),
          severity: 'error'
        })
      }
    }
  })

  const choose = (_e, trx) => {
    setTransaction(trx)
    setItems(
      (trx?.transaction_item || []).map((item) => ({
        guid: item.guid,
        name: products.find((p) => p.guid === item.product_id)?.name || item.name || 'Item',
        unit: item.satuan || item.product_satuan?.satuan?.name || '-',
        qty: Number(item.qty || 0),
        refund: Number(item.qty || 0) > 0 ? 1 : 0,
        notes: ''
      }))
    )
  }

  const update = (index, patch) =>
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)))

  return (
    <PageShell title="Buat Pengembalian">
      <Stack spacing={2}>
        <Alert severity="warning">
          Penyimpanan pengembalian belum aktif: di versi web pun tombolnya belum tersambung ke
          server. Form ini siap dipakai setelah endpoint backend tersedia.
        </Alert>
        <Autocomplete
          options={options}
          value={transaction}
          filterOptions={(list) => list}
          getOptionLabel={(o) => o.transaction_no || ''}
          isOptionEqualToValue={(a, b) => a.guid === b.guid}
          onInputChange={(_e, value, reasonChange) => reasonChange === 'input' && setSearch(value)}
          onChange={choose}
          renderInput={(params) => <TextField {...params} label="Pilih Transaksi" />}
        />
        <TextField label="Alasan" value={reason} onChange={(e) => setReason(e.target.value)} />

        <Box>
          <Typography variant="subtitle2" mb={1}>
            Produk yang dikembalikan
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Item</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell width={130}>Qty Refund</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell>Catatan</TableCell>
                <TableCell align="center">Aksi</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    Pilih terlebih dahulu transaksi
                  </TableCell>
                </TableRow>
              )}
              {items.map((item, index) => (
                <TableRow key={item.guid}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell align="right">{item.qty}</TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      type="number"
                      value={item.refund}
                      inputProps={{ min: 0, max: item.qty }}
                      onChange={(e) =>
                        update(index, {
                          refund: Math.min(item.qty, Math.max(0, parseInt(e.target.value, 10) || 0))
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      fullWidth
                      value={item.notes}
                      onChange={(e) => update(index, { notes: e.target.value })}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => setItems((p) => p.filter((_, i) => i !== index))}
                    >
                      <IconTrash size={16} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>

        <Box
          {...getRootProps()}
          sx={{
            p: 2,
            border: '1px dashed',
            borderColor: 'divider',
            borderRadius: 2,
            textAlign: 'center',
            cursor: 'pointer'
          }}
        >
          <input {...getInputProps()} />
          <IconUpload size={20} />
          <Typography variant="body2" color="text.secondary">
            {file ? file.name : 'Tarik file ke sini atau klik untuk memilih lampiran'}
          </Typography>
        </Box>
        <TextField
          label="Catatan"
          multiline
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button color="inherit" onClick={() => navigate('/transaction/return')}>
            Batal
          </Button>
          <Button variant="contained" disabled>
            Buat Pengembalian
          </Button>
        </Stack>
      </Stack>
    </PageShell>
  )
}
