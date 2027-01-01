import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import BookingService from '@renderer/services/bookingService'
import { useNotify } from '@renderer/utils/useNotify'

// Kembali ke front office bila outlet mewajibkan kasir dibuka dan belum dibuka
export const useCashierGuard = () => {
  const service = BookingService()
  const notify = useNotify()
  const navigate = useNavigate()
  const checked = useRef(false)

  useEffect(() => {
    if (checked.current) return
    checked.current = true
    service.isCashierBlocked().then((blocked) => {
      if (!blocked) return
      notify.warning('Kasir belum dibuka! Buka kasir terlebih dahulu.')
      navigate('/dashboard/frontoffice')
    })
  }, [service, notify, navigate])
}
