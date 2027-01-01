// Setiap halaman dipisah dan baru dimuat saat dibuka, agar aplikasi cepat dibuka
import { lazy } from 'react'
const ExpensesPage = lazy(() => import('./expensesPage').then((m) => ({ default: m.ExpensesPage })))
const DetailExpensesPage = lazy(() =>
  import('./expensesPage/detail').then((m) => ({ default: m.DetailExpensesPage }))
)
const ExpensesCategoryPage = lazy(() =>
  import('./expensesPage/category').then((m) => ({ default: m.ExpensesCategoryPage }))
)
const HomePage = lazy(() => import('./homePage').then((m) => ({ default: m.HomePage })))
const FrontOfficeDashboardPage = lazy(() =>
  import('./homePage/frontOffice').then((m) => ({ default: m.FrontOfficeDashboardPage }))
)
const InfoAppPage = lazy(() => import('./infoAppPage').then((m) => ({ default: m.InfoAppPage })))
const LoginPage = lazy(() => import('./loginPage').then((m) => ({ default: m.LoginPage })))
const ProductPage = lazy(() =>
  import('./productsPage/list').then((m) => ({ default: m.ProductPage }))
)
const DiscountPage = lazy(() =>
  import('./productsPage/discount').then((m) => ({ default: m.DiscountPage }))
)
const AddProductPage = lazy(() =>
  import('./productsPage/add').then((m) => ({ default: m.AddProductPage }))
)
const DetailTransactionPage = lazy(() =>
  import('./transactionPage/detail').then((m) => ({ default: m.DetailTransactionPage }))
)
const HistoryTransactionPage = lazy(() =>
  import('./transactionPage/history').then((m) => ({ default: m.HistoryTransactionPage }))
)
const InstoreTransactionPage = lazy(() =>
  import('./transactionPage/instore').then((m) => ({ default: m.InstoreTransactionPage }))
)
const EditProductPage = lazy(() =>
  import('./productsPage/edit').then((m) => ({ default: m.EditProductPage }))
)
const CreateTransactionPage = lazy(() =>
  import('./transactionPage/create').then((m) => ({ default: m.CreateTransactionPage }))
)
const DetailProductPage = lazy(() =>
  import('./productsPage/detail').then((m) => ({ default: m.DetailProductPage }))
)
const ListEmployeePage = lazy(() =>
  import('./employeePage/list').then((m) => ({ default: m.ListEmployeePage }))
)
const ShiftEmployeePage = lazy(() =>
  import('./employeePage/shift').then((m) => ({ default: m.ShiftEmployeePage }))
)
const CalenderShiftEmployeePage = lazy(() =>
  import('./employeePage/shift/calender').then((m) => ({ default: m.CalenderShiftEmployeePage }))
)
const ScheduleEmployeePage = lazy(() =>
  import('./employeePage/schedule').then((m) => ({ default: m.ScheduleEmployeePage }))
)
const PurchaseRequestPage = lazy(() =>
  import('./inventoryPage/purchase/request').then((m) => ({ default: m.PurchaseRequestPage }))
)
import { NotFoundPage } from './notFoundPage'
const CreatePurchaseRequestPage = lazy(() =>
  import('./inventoryPage/purchase/request/create').then((m) => ({
    default: m.CreatePurchaseRequestPage
  }))
)
const UpdatePurchaseRequestPage = lazy(() =>
  import('./inventoryPage/purchase/request/edit').then((m) => ({
    default: m.UpdatePurchaseRequestPage
  }))
)
const PurchaseOrderPage = lazy(() =>
  import('./inventoryPage/purchase/order').then((m) => ({ default: m.PurchaseOrderPage }))
)
const StockOpnamePage = lazy(() =>
  import('./inventoryPage/opname').then((m) => ({ default: m.StockOpnamePage }))
)
const CreateStockOpnamePage = lazy(() =>
  import('./inventoryPage/opname/create').then((m) => ({ default: m.CreateStockOpnamePage }))
)
const CreatePurchaseOrderPage = lazy(() =>
  import('./inventoryPage/purchase/order/create').then((m) => ({
    default: m.CreatePurchaseOrderPage
  }))
)
const SupplierPage = lazy(() =>
  import('./inventoryPage/supplier').then((m) => ({ default: m.SupplierPage }))
)
const StockRotationPage = lazy(() =>
  import('./inventoryPage/stock/rotation').then((m) => ({ default: m.StockRotationPage }))
)
const StockMovementPage = lazy(() =>
  import('./inventoryPage/stock/movement').then((m) => ({ default: m.StockMovementPage }))
)
const CreateStockMovementPage = lazy(() =>
  import('./inventoryPage/stock/movement/create').then((m) => ({
    default: m.CreateStockMovementPage
  }))
)
const ProductCategoryPage = lazy(() =>
  import('./productsPage/category').then((m) => ({ default: m.ProductCategoryPage }))
)
const RatePlanPage = lazy(() =>
  import('./productsPage/rate-plan').then((m) => ({ default: m.RatePlanPage }))
)
const ProductCalendarPage = lazy(() =>
  import('./productsPage/calendar').then((m) => ({ default: m.ProductCalendarPage }))
)
const ProductAllotmentManagerPage = lazy(() =>
  import('./productsPage/allotment-manager').then((m) => ({
    default: m.ProductAllotmentManagerPage
  }))
)
const DynamicPricingSettingsPage = lazy(() =>
  import('./productsPage/dynamic-pricing-settings').then((m) => ({
    default: m.DynamicPricingSettingsPage
  }))
)
const TransactionActivityPage = lazy(() =>
  import('./otherPage/transactionActivity').then((m) => ({ default: m.TransactionActivityPage }))
)
const RoomActivityPage = lazy(() =>
  import('./settingPage/room/activity').then((m) => ({ default: m.RoomActivityPage }))
)
const SettingReceiptPage = lazy(() =>
  import('./settingPage/receipt').then((m) => ({ default: m.SettingReceiptPage }))
)
const UnitPage = lazy(() => import('./otherPage/satuan').then((m) => ({ default: m.UnitPage })))
const ReportFarmPage = lazy(() =>
  import('./reportPage/farm').then((m) => ({ default: m.ReportFarmPage }))
)
const ReportExpensesPage = lazy(() =>
  import('./reportPage/expenses').then((m) => ({ default: m.ReportExpensesPage }))
)
const ReportCategoryPage = lazy(() =>
  import('./reportPage/category').then((m) => ({ default: m.ReportCategoryPage }))
)
const ReportTransactionPage = lazy(() =>
  import('./reportPage/transaction').then((m) => ({ default: m.ReportTransactionPage }))
)
const ReportCashierPage = lazy(() =>
  import('./reportPage/cashier').then((m) => ({ default: m.ReportCashierPage }))
)
const ReportInvoicePage = lazy(() =>
  import('./reportPage/invoice').then((m) => ({ default: m.ReportInvoicePage }))
)
const ReportIncomeCustomerPage = lazy(() =>
  import('./reportPage/incomeCustomer').then((m) => ({ default: m.ReportIncomeCustomerPage }))
)
const ReportSalesPage = lazy(() =>
  import('./reportPage/sales').then((m) => ({ default: m.ReportSalesPage }))
)
const ReportDeliveryOrderPage = lazy(() =>
  import('./reportPage/deliveryOrder').then((m) => ({ default: m.ReportDeliveryOrderPage }))
)
const ReportPresensiPage = lazy(() =>
  import('./reportPage/presensi').then((m) => ({ default: m.ReportPresensiPage }))
)
const ReportProfitPage = lazy(() =>
  import('./reportPage/profit').then((m) => ({ default: m.ReportProfitPage }))
)
const ReportCommissionPage = lazy(() =>
  import('./reportPage/commission').then((m) => ({ default: m.ReportCommissionPage }))
)
const ReportVisitPage = lazy(() =>
  import('./reportPage/visit').then((m) => ({ default: m.ReportVisitPage }))
)
const LockCardPage = lazy(() => import('./lockCardPage').then((m) => ({ default: m.LockCardPage })))
const InvoicePage = lazy(() =>
  import('./transactionPage/invoice').then((m) => ({ default: m.InvoicePage }))
)
const CreateInvoicePage = lazy(() =>
  import('./transactionPage/invoice/create').then((m) => ({ default: m.CreateInvoicePage }))
)
const InvoiceDetailPage = lazy(() =>
  import('./transactionPage/invoice/detail').then((m) => ({ default: m.InvoiceDetailPage }))
)
const EditInvoicePage = lazy(() =>
  import('./transactionPage/invoice/edit').then((m) => ({ default: m.EditInvoicePage }))
)
const InvoiceInstalmentPage = lazy(() =>
  import('./transactionPage/instalment').then((m) => ({ default: m.InvoiceInstalmentPage }))
)
const TransactionInstalmentPage = lazy(() =>
  import('./transactionPage/instalment').then((m) => ({ default: m.TransactionInstalmentPage }))
)
const DeliveryOrderPage = lazy(() =>
  import('./transactionPage/do').then((m) => ({ default: m.DeliveryOrderPage }))
)
const CreateDeliveryOrderPage = lazy(() =>
  import('./transactionPage/do/create').then((m) => ({ default: m.CreateDeliveryOrderPage }))
)
const DeliveryOrderDetailPage = lazy(() =>
  import('./transactionPage/do/detail').then((m) => ({ default: m.DeliveryOrderDetailPage }))
)
const ReturnPage = lazy(() =>
  import('./transactionPage/return').then((m) => ({ default: m.ReturnPage }))
)
const CreateReturnPage = lazy(() =>
  import('./transactionPage/return/create').then((m) => ({ default: m.CreateReturnPage }))
)
const VisitPage = lazy(() =>
  import('./transactionPage/visit').then((m) => ({ default: m.VisitPage }))
)
const VisitSchedulePage = lazy(() =>
  import('./transactionPage/visit/schedule').then((m) => ({ default: m.VisitSchedulePage }))
)
const VoucherPage = lazy(() =>
  import('./productsPage/voucher').then((m) => ({ default: m.VoucherPage }))
)
const DynamicPricingPage = lazy(() =>
  import('./productsPage/dynamic').then((m) => ({ default: m.DynamicPricingPage }))
)
const DynamicDmbPricingPage = lazy(() =>
  import('./productsPage/dynamic-dmb').then((m) => ({ default: m.DynamicDmbPricingPage }))
)
const ProductConnectionsPage = lazy(() =>
  import('./productsPage/connections').then((m) => ({ default: m.ProductConnectionsPage }))
)
const CustomerPage = lazy(() => import('./customerPage').then((m) => ({ default: m.CustomerPage })))
const CustomerFormPage = lazy(() => import('./customerPage/form'))
const NightAuditPage = lazy(() =>
  import('./transactionPage/night-audit').then((m) => ({ default: m.NightAuditPage }))
)
const ReceivePage = lazy(() =>
  import('./inventoryPage/receive').then((m) => ({ default: m.ReceivePage }))
)
const CreateReceivePage = lazy(() =>
  import('./inventoryPage/receive/create').then((m) => ({ default: m.CreateReceivePage }))
)
const SupplierQuotationPage = lazy(() =>
  import('./inventoryPage/purchase/quotation').then((m) => ({ default: m.SupplierQuotationPage }))
)
const TerminalSettingPage = lazy(() =>
  import('./settingPage/terminals').then((m) => ({ default: m.TerminalSettingPage }))
)

const ReportHubPage = lazy(() => import('./reportPage/hub'))
const ReportRevenuePage = lazy(() => import('./reportPage/revenue'))
const ReportChannelPage = lazy(() => import('./reportPage/channel'))
const ReportProductPage = lazy(() => import('./reportPage/product'))
const ReportPaymentMethodPage = lazy(() => import('./reportPage/paymentMethod'))
const ReportRoomSalesPage = lazy(() => import('./reportPage/roomSales'))
const ReportTableSalesPage = lazy(() => import('./reportPage/tableSales'))
const ReportCheckinAnalysisPage = lazy(() => import('./reportPage/checkinAnalysis'))
const ReportFrontOfficePage = lazy(() => import('./reportPage/frontOffice'))
const ReportHousekeepingPage = lazy(() => import('./reportPage/housekeeping'))
const ReportLatenessPage = lazy(() => import('./reportPage/lateness'))
const ReportBreakfastPage = lazy(() => import('./reportPage/breakfast'))
const ReportTaxPage = lazy(() => import('./reportPage/tax'))
const ReportPrintLogPage = lazy(() => import('./reportPage/printLog'))

const SmartLockLogPage = lazy(() => import('./settingPage/smartlock'))
const CommissionSettingPage = lazy(() => import('./settingPage/commission'))
const BankSettingPage = lazy(() => import('./settingPage/banks'))
const BalancePage = lazy(() => import('./settingPage/balance'))
const BillingPage = lazy(() => import('./settingPage/billing'))
const RoleSettingPage = lazy(() => import('./settingPage/roles'))
const ApprovalSettingPage = lazy(() => import('./settingPage/approval'))
const RoomSettingPage = lazy(() => import('./settingPage/rooms'))
const PaymentGatewayPage = lazy(() => import('./settingPage/payment-gateway'))
const MerchantSettingPage = lazy(() => import('./settingPage/merchant'))
const AttendancePage = lazy(() => import('./employeePage/attendance'))
const OvertimePage = lazy(() => import('./employeePage/overtime'))
const RecapPage = lazy(() => import('./employeePage/recap'))
const ReprimandPage = lazy(() => import('./employeePage/reprimand'))
const ActivityPage = lazy(() => import('./employeePage/activity'))
const SalesMonitoringPage = lazy(() => import('./employeePage/sales'))
const CommissionPage = lazy(() => import('./employeePage/commission'))
const PayrollPage = lazy(() => import('./employeePage/payroll'))
const PatrolPage = lazy(() => import('./employeePage/patrol'))
const BreakfastListPage = lazy(() => import('./transactionPage/breakfast'))
const BreakfastDetailPage = lazy(() => import('./transactionPage/breakfast/detail'))
const GuestTransactionPage = lazy(() => import('./transactionPage/guest'))
const OtaTransactionPage = lazy(() => import('./transactionPage/ota'))

const ChannelManagerPage = lazy(() => import('./productsPage/channelManager'))

const OutOfOrderPage = lazy(() => import('./housekeepingPage/ooo'))
const WorkOrderPage = lazy(() => import('./housekeepingPage/ooo/workOrder'))

const WarehousePage = lazy(() => import('./inventoryPage/warehouse'))

const FinanceSchedulerPage = lazy(() => import('./financePage/scheduler'))
const FinanceCalendarPage = lazy(() => import('./financePage/calendar'))

const AssetListPage = lazy(() => import('./assetPage/list'))
const AssetCategoryPage = lazy(() => import('./assetPage/category'))
const AssetFormPage = lazy(() => import('./assetPage/form'))
const AssetMaintenancePage = lazy(() => import('./assetPage/maintenance'))
const AssetTransferPage = lazy(() => import('./assetPage/transfer'))
const AssetTransferCreatePage = lazy(() => import('./assetPage/transferCreate'))
const AssetViewPage = lazy(() => import('./assetPage/view'))
const AssetWorkOrderPage = lazy(() => import('./assetPage/workOrder'))

const MailPage = lazy(() => import('./officePage/mail'))
const DispositionPage = lazy(() => import('./officePage/disposition'))

const TrackerItemsPage = lazy(() => import('./trackerPage/items'))
const TrackerItemCreatePage = lazy(() => import('./trackerPage/itemCreate'))
const TrackerSubLocationsPage = lazy(() => import('./trackerPage/subLocations'))
const TrackerTasksPage = lazy(() => import('./trackerPage/tasks'))
const TrackerConsumptionPage = lazy(() => import('./trackerPage/consumption'))

const FarmDashboardPage = lazy(() => import('./farmPage/dashboard'))
const FarmChickInPage = lazy(() => import('./farmPage/chickIn'))
const FarmDailyRecordsPage = lazy(() => import('./farmPage/dailyRecords'))
const FarmFeedReceiptsPage = lazy(() => import('./farmPage/feedReceipts'))
const FarmFlocksHistoryPage = lazy(() => import('./farmPage/flocksHistory'))
const FarmRecordsHistoryPage = lazy(() => import('./farmPage/recordsHistory'))

const TransportLayoutsPage = lazy(() => import('./transportPage/layouts'))
const TransportRoutesPage = lazy(() => import('./transportPage/routes'))
const TransportTripsPage = lazy(() => import('./transportPage/trips'))

const XenplatformApprovalPage = lazy(() => import('./officePage/xenplatformApproval'))
const TargetPage = lazy(() => import('./otherPage/target'))
const StockPrintPage = lazy(() => import('./productsPage/stockPrint'))
const DnaGroupPage = lazy(() => import('./homePage/dnaGroup'))

const RoomChartPage = lazy(() => import('./homePage/roomChart'))
const ImportTemplatePage = lazy(() => import('./otherPage/importTemplate'))
const TrackerTransactionsPage = lazy(() => import('./trackerPage/transactions'))

export {
  RoomChartPage,
  ImportTemplatePage,
  TrackerTransactionsPage,
  XenplatformApprovalPage,
  TargetPage,
  StockPrintPage,
  DnaGroupPage,
  TransportLayoutsPage,
  TransportRoutesPage,
  TransportTripsPage,
  FarmDashboardPage,
  FarmChickInPage,
  FarmDailyRecordsPage,
  FarmFeedReceiptsPage,
  FarmFlocksHistoryPage,
  FarmRecordsHistoryPage,
  TrackerItemsPage,
  TrackerItemCreatePage,
  TrackerSubLocationsPage,
  TrackerTasksPage,
  TrackerConsumptionPage,
  MailPage,
  DispositionPage,
  AssetListPage,
  AssetCategoryPage,
  AssetFormPage,
  AssetMaintenancePage,
  AssetTransferPage,
  AssetTransferCreatePage,
  AssetViewPage,
  AssetWorkOrderPage,
  FinanceSchedulerPage,
  FinanceCalendarPage,
  WarehousePage,
  OutOfOrderPage,
  WorkOrderPage,
  ChannelManagerPage,
  BreakfastListPage,
  BreakfastDetailPage,
  GuestTransactionPage,
  OtaTransactionPage,
  PatrolPage,
  CommissionPage,
  PayrollPage,
  ReprimandPage,
  ActivityPage,
  SalesMonitoringPage,
  AttendancePage,
  OvertimePage,
  RecapPage,
  SmartLockLogPage,
  CommissionSettingPage,
  BankSettingPage,
  BalancePage,
  BillingPage,
  RoleSettingPage,
  ApprovalSettingPage,
  RoomSettingPage,
  PaymentGatewayPage,
  MerchantSettingPage,
  NotFoundPage,
  LockCardPage,
  HomePage,
  LoginPage,
  InfoAppPage,
  ExpensesPage,
  DetailExpensesPage,
  ExpensesCategoryPage,
  HistoryTransactionPage,
  InstoreTransactionPage,
  DetailTransactionPage,
  FrontOfficeDashboardPage,
  ProductPage,
  DiscountPage,
  AddProductPage,
  EditProductPage,
  DetailProductPage,
  CreateTransactionPage,
  ListEmployeePage,
  ShiftEmployeePage,
  CalenderShiftEmployeePage,
  ScheduleEmployeePage,
  PurchaseRequestPage,
  CreatePurchaseRequestPage,
  UpdatePurchaseRequestPage,
  PurchaseOrderPage,
  CreatePurchaseOrderPage,
  StockOpnamePage,
  CreateStockOpnamePage,
  SupplierPage,
  StockRotationPage,
  StockMovementPage,
  CreateStockMovementPage,
  ProductCategoryPage,
  RatePlanPage,
  ProductCalendarPage,
  ProductAllotmentManagerPage,
  DynamicPricingSettingsPage,
  TransactionActivityPage,
  RoomActivityPage,
  SettingReceiptPage,
  UnitPage,
  ReportFarmPage,
  ReportExpensesPage,
  ReportCategoryPage,
  ReportTransactionPage,
  ReportCashierPage,
  ReportInvoicePage,
  ReportIncomeCustomerPage,
  ReportSalesPage,
  ReportDeliveryOrderPage,
  ReportPresensiPage,
  ReportProfitPage,
  ReportCommissionPage,
  ReportVisitPage,
  InvoicePage,
  CreateInvoicePage,
  InvoiceDetailPage,
  EditInvoicePage,
  InvoiceInstalmentPage,
  TransactionInstalmentPage,
  DeliveryOrderPage,
  CreateDeliveryOrderPage,
  DeliveryOrderDetailPage,
  ReturnPage,
  CreateReturnPage,
  VisitPage,
  VisitSchedulePage,
  VoucherPage,
  DynamicPricingPage,
  DynamicDmbPricingPage,
  ProductConnectionsPage,
  CustomerPage,
  CustomerFormPage,
  NightAuditPage,
  ReceivePage,
  CreateReceivePage,
  SupplierQuotationPage,
  TerminalSettingPage,
  ReportHubPage,
  ReportRevenuePage,
  ReportChannelPage,
  ReportProductPage,
  ReportPaymentMethodPage,
  ReportRoomSalesPage,
  ReportTableSalesPage,
  ReportCheckinAnalysisPage,
  ReportFrontOfficePage,
  ReportHousekeepingPage,
  ReportLatenessPage,
  ReportBreakfastPage,
  ReportTaxPage,
  ReportPrintLogPage
}
