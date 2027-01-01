import { useParams } from 'react-router-dom'
import InvoiceForm from '../InvoiceForm'

export const EditInvoicePage = () => {
  const { id } = useParams()
  return <InvoiceForm guid={id} />
}
