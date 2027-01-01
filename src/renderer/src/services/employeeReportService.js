import { useAxiosInstance } from '@renderer/api/axiosInstance'

const EmployeeReportService = () => {
  const api = useAxiosInstance()
  const get = async (url, params) => (await api.get(url, { params })).data

  return {
    getEmployees: (params) => get('/product-service/employee', params),
    getOutlets: () => get('/product-service/outlets'),
    getAttendance: (params) => get('/attendance/all', params),
    getRecap: (params) => get('/attendance/recap', params),
    getOvertime: (params) => get('/leave-schedule', { ...params, type: 'OVERTIME' }),
    getReprimands: (params) => get('/attendance/reprimand-letter', params),
    getActivities: (params) => get('/attendance/attendance-activity', params),
    getSalesHistory: (params) => get('/merchant/visit-sales-history', params),
    getCommissions: (params) => get('/trx-service/group-commission', params),
    createCommission: (body) => api.post('/trx-service/group-commission', body),
    deleteCommission: (guid) => api.delete(`/trx-service/group-commission/${guid}`),
    getProducts: (outlet) => get('/product-service/products', { outletId: outlet, stock: true }),
    getPayroll: (params) => get('/attendance/payroll', params),
    getPayrollPreview: (params) => get('/attendance/payroll/preview', params),
    generatePayroll: (body) => api.post('/attendance/payroll/generate', body),
    updatePayroll: (guid, body) => api.put(`/attendance/payroll/${guid}`, body),
    getPayrollSlip: (guid) => get(`/attendance/payroll/${guid}/slip`),
    getFinanceReport: (params) => get('/attendance/report-finance', params),
    getPayrollRecap: (params) => get('/attendance/payroll/recap-outlet', params),
    getEmployee: (guid) => get(`/product-service/employee/${guid}`),
    updateEmployee: (guid, body) => api.put(`/product-service/employee/${guid}`, body),
    getPayrollSetting: (guid) => get(`/attendance/employee-payroll-settings/${guid}`),
    savePayrollSetting: (guid, body) =>
      api.put(`/attendance/employee-payroll-settings/${guid}`, body),

    getCareers: (params) => get('/attendance/career-history', params),
    createCareer: (body) => api.post('/attendance/career-history', body),
    getCasbons: (params) => get('/trx-service/casbon-employee', params),
    createCasbon: (body) => api.post('/trx-service/casbon-employee', body),

    getCheckpoints: (params) => get('/attendance/patrol-checkpoints', params),
    getPatrolLogs: (params) => get('/attendance/patrol-logs', params),
    saveCheckpoint: (guid, body) =>
      guid
        ? api.put(`/attendance/patrol-checkpoints/${guid}`, body)
        : api.post('/attendance/patrol-checkpoints', body),
    deleteCheckpoint: (guid) => api.delete(`/attendance/patrol-checkpoints/${guid}`),

    createLeave: (body) => api.post('/leave-schedule', body),
    updateLeave: (guid, body) => api.put(`/leave-schedule/${guid}`, body)
  }
}

export default EmployeeReportService
