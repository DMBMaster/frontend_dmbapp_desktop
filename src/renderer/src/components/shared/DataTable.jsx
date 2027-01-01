/* eslint-disable react/prop-types */
import { Fragment, useState } from 'react'
import {
  Box,
  CircularProgress,
  Collapse,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography
} from '@mui/material'
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react'

// Tabel daftar standar: loading, kosong, baris yang bisa dibuka, dan paginasi (page mulai 1)
const DataTable = ({
  columns,
  rows,
  loading,
  empty = 'Belum ada data',
  rowKey = (row, index) => row.guid || row.id || index,
  renderExpand,
  pagination
}) => {
  const [opened, setOpened] = useState({})
  const span = columns.length + (renderExpand ? 1 : 0)

  return (
    <Box>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {renderExpand && <TableCell width={48} />}
              {columns.map((c) => (
                <TableCell key={c.key || c.label} align={c.align} sx={{ fontWeight: 700 }}>
                  {c.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading || rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={span} align="center" sx={{ py: 5 }}>
                  {loading ? (
                    <CircularProgress size={28} />
                  ) : (
                    <Typography color="text.secondary">{empty}</Typography>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, index) => {
                const key = rowKey(row, index)
                return (
                  <Fragment key={key}>
                    <TableRow hover>
                      {renderExpand && (
                        <TableCell>
                          <IconButton
                            size="small"
                            onClick={() => setOpened((p) => ({ ...p, [key]: !p[key] }))}
                          >
                            {opened[key] ? (
                              <IconChevronDown size={16} />
                            ) : (
                              <IconChevronRight size={16} />
                            )}
                          </IconButton>
                        </TableCell>
                      )}
                      {columns.map((c) => (
                        <TableCell key={c.key || c.label} align={c.align}>
                          {c.render ? c.render(row, index) : (row[c.key] ?? '-')}
                        </TableCell>
                      ))}
                    </TableRow>
                    {renderExpand && (
                      <TableRow>
                        <TableCell colSpan={span} sx={{ py: 0, bgcolor: 'grey.50' }}>
                          <Collapse in={Boolean(opened[key])} unmountOnExit>
                            <Box p={2}>{renderExpand(row)}</Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {pagination && (
        <TablePagination
          component="div"
          count={pagination.total || 0}
          page={Math.max(0, pagination.page - 1)}
          rowsPerPage={pagination.pageSize}
          rowsPerPageOptions={[10, 15, 20, 25, 50]}
          labelRowsPerPage="Baris per halaman"
          onPageChange={(_e, page) => pagination.onPage(page + 1)}
          onRowsPerPageChange={(e) => {
            pagination.onPageSize(Number(e.target.value))
            pagination.onPage(1)
          }}
        />
      )}
    </Box>
  )
}

export default DataTable
