/* eslint-disable react/prop-types */
import { useState } from 'react'
import {
  Alert,
  Autocomplete,
  Button,
  Checkbox,
  CircularProgress,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField
} from '@mui/material'
import PageShell from '@renderer/components/shared/PageShell'
import ConfirmDialog from '@renderer/components/shared/ConfirmDialog'
import SettingService from '@renderer/services/settingService'
import { outletId } from '@renderer/utils/format'
import { useNotify } from '@renderer/utils/useNotify'
import { useReport } from '@renderer/pages/reportPage/shared/hooks'

const ACTIONS = [
  ['read', 'Read'],
  ['create', 'Create'],
  ['update', 'Edit'],
  ['delete', 'Delete']
]

const toActionList = (actions) => {
  if (Array.isArray(actions)) return actions.map((a) => a?.name || String(a))
  if (typeof actions === 'string')
    return actions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  return Object.keys(actions || {}).filter((k) => actions[k])
}

const collectActions = (modules, result = {}) => {
  ;(Array.isArray(modules) ? modules : []).forEach((m) => {
    if (m.guid) result[m.guid] = toActionList(m.action_module || m.action || m.actions)
    collectActions(m.childs, result)
  })
  return result
}

// Urutkan modul sebagai pohon; yang induknya tidak ditemukan diletakkan di akhir
const asTree = (list) => {
  const walk = (parentId, depth) =>
    list
      .filter((m) => (m.parent_id ?? null) === parentId)
      .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
      .flatMap((m) => [{ ...m, depth }, ...walk(m.id, depth + 1)])
  const tree = walk(null, 0)
  return [...tree, ...list.filter((m) => !tree.some((t) => t.guid === m.guid))]
}

const EmployeePicker = ({ employees, value, onChange }) => (
  <Autocomplete
    size="small"
    options={employees}
    value={value}
    onChange={(_e, v) => onChange(v)}
    getOptionLabel={(o) => o.employee_name || ''}
    isOptionEqualToValue={(o, v) => o.guid === v.guid}
    renderInput={(params) => <TextField {...params} label="Pilih Pegawai" />}
    sx={{ minWidth: 300 }}
  />
)

const userRoleOf = async (service, employee) => {
  const res = await service.getUserRole(employee.user_id, outletId())
  return (Array.isArray(res) ? res[0] : null) || null
}

const AssignRole = ({ service, employees }) => {
  const notify = useNotify()
  const [employee, setEmployee] = useState(null)
  const [choice, setChoice] = useState(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const roles = useReport(async () => (await service.getRoles())?.data || [], [], {
    initial: [],
    errorText: 'Gagal memuat daftar role'
  })
  const current = useReport(
    async () => ({ link: await userRoleOf(service, employee) }),
    [employee?.user_id],
    { enabled: Boolean(employee), errorText: 'Gagal memuat role pegawai' }
  )
  const link = current.data?.link

  const reset = () => {
    setEmployee(null)
    setChoice(null)
    setName('')
    setDescription('')
  }

  const save = async () => {
    const existing = typeof choice === 'object' ? choice : null
    if (!existing && !name.trim()) return notify.warning('Pilih role atau ketik nama role baru')
    setBusy(true)
    try {
      let roleId = existing?.guid
      if (!roleId) {
        const res = await service.createRole({
          outlet_id: outletId(),
          name: name.trim(),
          description,
          is_active: true,
          type: 'outlet',
          modules: []
        })
        roleId = res.data?.data?.guid
        if (!roleId) throw new Error('Role baru tidak mengembalikan ID')
      }
      await service.saveUserRole(link?.guid, {
        outlet_id: outletId(),
        user_id: employee.user_id,
        role_id: roleId
      })
      notify.success('Role pegawai tersimpan')
      reset()
      roles.reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan role')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Stack gap={2} maxWidth={520}>
      <EmployeePicker
        employees={employees}
        value={employee}
        onChange={(v) => {
          setEmployee(v)
          setChoice(null)
          setName('')
          setDescription('')
        }}
      />
      {employee && !current.loading && (
        <Alert severity="info">
          Role saat ini: <b>{link?.role?.name || 'Belum ada'}</b>
        </Alert>
      )}
      <Autocomplete
        freeSolo
        size="small"
        disabled={!employee}
        options={roles.data || []}
        inputValue={name}
        onInputChange={(_e, value) => {
          setName(value)
          if (choice?.name !== value) setChoice(null)
        }}
        onChange={(_e, value) => {
          const picked = typeof value === 'object' ? value : null
          setChoice(picked)
          setDescription(picked?.description || '')
        }}
        getOptionLabel={(o) => (typeof o === 'string' ? o : o.name || '')}
        renderOption={(props, o) => (
          <li {...props} key={o.guid}>
            {o.name}
          </li>
        )}
        renderInput={(params) => <TextField {...params} label="Pilih atau ketik nama role" />}
      />
      <TextField
        size="small"
        label="Deskripsi"
        disabled={!employee || Boolean(choice)}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <Button
        variant="contained"
        disabled={!employee || current.loading || busy || !name.trim()}
        onClick={save}
      >
        {busy ? 'Menyimpan...' : 'Assign Role'}
      </Button>
    </Stack>
  )
}

const AccessEditor = ({ service, employees }) => {
  const notify = useNotify()
  const [employee, setEmployee] = useState(null)
  const [draft, setDraft] = useState({ userId: null, actions: {} })
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const modules = useReport(async () => (await service.getModules())?.data || [], [], {
    initial: [],
    errorText: 'Gagal memuat daftar modul'
  })
  const current = useReport(
    async () => {
      const link = await userRoleOf(service, employee)
      setDraft({ userId: employee.user_id, actions: collectActions(link?.role?.modules) })
      return { userId: employee.user_id, role: link?.role }
    },
    [employee?.user_id],
    { enabled: Boolean(employee), errorText: 'Gagal memuat hak akses' }
  )

  // Hanya pakai role milik pegawai yang sedang dipilih
  const ready = !current.loading && current.data?.userId === employee?.user_id
  const role = ready ? current.data?.role : null
  const actions = ready && draft.userId === employee?.user_id ? draft.actions : {}
  const locked = !role || role.type === 'universal'

  const toggle = (guid, action) =>
    setDraft((d) => {
      const list = d.actions[guid] || []
      return {
        ...d,
        actions: {
          ...d.actions,
          [guid]: list.includes(action) ? list.filter((a) => a !== action) : [...list, action]
        }
      }
    })

  const save = async () => {
    setBusy(true)
    try {
      await service.updateRole(role.guid, {
        outlet_id: outletId(),
        modules: Object.entries(actions)
          .filter(([, list]) => list.length)
          .map(([module_id, action]) => ({ module_id, action }))
      })
      notify.success('Hak akses tersimpan')
      current.reload()
    } catch (error) {
      notify.error(error, 'Gagal menyimpan hak akses')
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  const all = modules.data || []
  const groups = [
    ['WEB MODULES', asTree(all.filter((m) => m.link !== 'mobile'))],
    ['MOBILE MODULES', asTree(all.filter((m) => m.link === 'mobile'))]
  ].filter(([, list]) => list.length)

  return (
    <>
      <Stack direction="row" gap={2} mb={2} flexWrap="wrap" alignItems="center">
        <EmployeePicker employees={employees} value={employee} onChange={setEmployee} />
        {role && (
          <Alert severity="info" sx={{ py: 0 }}>
            {role.name} {role.description}
          </Alert>
        )}
        <Button
          variant="contained"
          disabled={locked || busy}
          onClick={() => setConfirming(true)}
          sx={{ ml: 'auto' }}
        >
          Update Akses
        </Button>
      </Stack>
      {employee && ready && !role && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Pegawai ini belum punya role. Atur dulu di tab Assign Role.
        </Alert>
      )}
      {role?.type === 'universal' && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Role universal tidak bisa diubah.
        </Alert>
      )}
      {modules.loading || current.loading ? (
        <Stack alignItems="center" py={5}>
          <CircularProgress />
        </Stack>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nama Modul</TableCell>
                {ACTIONS.map(([id, label]) => (
                  <TableCell key={id} align="center">
                    {label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {groups.map(([title, list]) => [
                <TableRow key={title}>
                  <TableCell colSpan={5} sx={{ fontWeight: 700, color: 'primary.main' }}>
                    {title}
                  </TableCell>
                </TableRow>,
                ...list.map((m) => (
                  <TableRow key={m.guid} hover>
                    <TableCell sx={{ pl: 2 + m.depth * 4, fontWeight: m.depth ? 400 : 600 }}>
                      {m.name}
                    </TableCell>
                    {ACTIONS.map(([id]) => (
                      <TableCell key={id} align="center">
                        {(!Array.isArray(m.action) || m.action.some((a) => a.name === id)) && (
                          <Checkbox
                            size="small"
                            disabled={locked}
                            checked={Boolean(actions[m.guid]?.includes(id))}
                            onChange={() => toggle(m.guid, id)}
                          />
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ])}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {confirming && (
        <ConfirmDialog
          title="Update Hak Akses"
          text={`Perubahan berlaku untuk semua pegawai yang memakai role "${role.name}". Lanjutkan?`}
          confirmLabel="Simpan"
          loading={busy}
          onConfirm={save}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  )
}

const RoleSettingPage = ({ initialTab = 0 }) => {
  const service = SettingService()
  const [tab, setTab] = useState(initialTab)
  const employees = useReport(
    async () => (await service.getEmployees({ outlet_id: outletId(), ps: 500 }))?.data || [],
    [],
    { initial: [], errorText: 'Gagal memuat pegawai' }
  )

  return (
    <PageShell title="Data Hak Akses">
      <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Hak Akses Role" />
        <Tab label="Assign Role" />
      </Tabs>
      {tab === 0 ? (
        <AccessEditor service={service} employees={employees.data || []} />
      ) : (
        <AssignRole service={service} employees={employees.data || []} />
      )}
    </PageShell>
  )
}

export default RoleSettingPage
