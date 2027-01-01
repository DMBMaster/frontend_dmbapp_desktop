/* eslint-disable react/prop-types */
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle
} from '@mui/material'

const ConfirmDialog = ({
  title,
  text,
  confirmLabel = 'Ya',
  color = 'primary',
  loading,
  onConfirm,
  onClose
}) => (
  <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
    <DialogTitle>{title}</DialogTitle>
    <DialogContent>
      <DialogContentText>{text}</DialogContentText>
    </DialogContent>
    <DialogActions sx={{ p: 2 }}>
      <Button color="inherit" onClick={onClose}>
        Batal
      </Button>
      <Button variant="contained" color={color} disabled={loading} onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
)

export default ConfirmDialog
