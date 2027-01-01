/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Autocomplete,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField
} from '@mui/material'
import { IconPlus } from '@tabler/icons-react'
import AssetService from '@renderer/services/assetService'
import PageShell from '@renderer/components/shared/PageShell'
import DataTable from '@renderer/components/shared/DataTable'
import { useOutlets, useReport } from '@renderer/pages/reportPage/shared/hooks'
import { useNotify } from '@renderer/utils/useNotify'
import { outletId } from '@renderer/utils/format'
import { OutletSelect } from './shared'

const CategoryDialog = ({ outlet, onClose, onSaved }) => {
  const service = AssetService()
  const notify = useNotify()
  const [parent, setParent] = useState(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [saving, setSaving] = useState(false)
  const all = useReport(
    async () => (await service.getCategories({ outlet_id: outlet, ps: 500 })).rows,
    [outlet],
    { initial: [], errorText: 'Gagal memuat kategori' }
  )

  const submit = async () => {
    setSaving(true)
    try {
      await service.createCategory({
        name: name.trim(),
        code: code.trim(),
        parent_id: parent?.guid || null,
        outlet_id: outlet
      })
      notify.success('Berhasil menambah kategori baru')
      onSaved()
      onClose()
    } catch (error) {
      notify.error(error, 'Gagal menambah kategori')
      setSaving(false)
    }
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Tambah Kategori</DialogTitle>
      <DialogContent>
        <Stack gap={2} pt={1}>
          <Autocomplete
            size="small"
            value={parent}
            options={all.data || []}
            loading={all.loading}
            getOptionLabel={(o) => o.name || ''}
            isOptionEqualToValue={(a, b) => a.guid === b.guid}
            onChange={(_e, v) => setParent(v)}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Induk Kategori (opsional)"
                helperText="Isi untuk membuat sub kategori"
              />
            )}
          />
          <TextField
            size="small"
            label={parent ? 'Nama Sub Kategori' : 'Nama Kategori'}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            size="small"
            label="Kode"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>
          Batal
        </Button>
        <Button
          variant="contained"
          disabled={saving || !name.trim() || !code.trim()}
          onClick={submit}
        >
          Simpan
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const AssetCategoryPage = () => {
  const service = AssetService()
  const outlets = useOutlets()
  const [outlet, setOutlet] = useState(outletId() || '')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const { data, loading, reload } = useReport(
    () => service.getCategories({ outlet_id: outlet, p: page, ps: pageSize }),
    [outlet, page, pageSize],
    {
      enabled: Boolean(outlet),
      initial: { rows: [], meta: {} },
      errorText: 'Gagal memuat kategori'
    }
  )
  const keyword = search.toLowerCase()
  const rows = (data?.rows || []).filter((r) =>
    `${r.name} ${r.code}`.toLowerCase().includes(keyword)
  )

  return (
    <PageShell
      title="Kategori Aset"
      toolbar={
        <>
          <OutletSelect
            all={false}
            value={outlet}
            outlets={outlets}
            onChange={(v) => {
              setOutlet(v)
              setPage(1)
            }}
          />
          <TextField
            size="small"
            placeholder="Cari di halaman ini..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </>
      }
      actions={
        <Button
          variant="contained"
          startIcon={<IconPlus size={18} />}
          disabled={!outlet}
          onClick={() => setAdding(true)}
        >
          Tambah
        </Button>
      }
    >
      <DataTable
        loading={loading}
        rows={rows}
        empty="Belum ada kategori"
        pagination={{
          page,
          pageSize,
          total: data?.meta?.totalCount ?? rows.length,
          onPage: setPage,
          onPageSize: setPageSize
        }}
        columns={[
          { label: 'No', render: (_r, i) => (page - 1) * pageSize + i + 1 },
          { label: 'Outlet', render: (r) => r.outlet?.name || '-' },
          { label: 'Nama', key: 'name' },
          { label: 'Kode', key: 'code' },
          {
            label: 'Sub Kategori',
            render: (r) =>
              r.sub_categories?.length ? (
                <Stack direction="row" gap={0.5} flexWrap="wrap">
                  {r.sub_categories.map((s) => (
                    <Chip key={s.guid || s.name} size="small" label={s.name} />
                  ))}
                </Stack>
              ) : (
                '-'
              )
          }
        ]}
      />
      {adding && (
        <CategoryDialog outlet={outlet} onClose={() => setAdding(false)} onSaved={reload} />
      )}
    </PageShell>
  )
}

export default AssetCategoryPage
