import { ExpensesPage } from './expensesPage'
import { DetailExpensesPage } from './expensesPage/detail'
import { ExpensesCategoryPage } from './expensesPage/category'
import { HomePage } from './homePage'
import { FrontOfficeDashboardPage } from './homePage/frontOffice'
import { InfoAppPage } from './infoAppPage'
import { LoginPage } from './loginPage'
import { ProductPage } from './productsPage/list'
import { DiscountPage } from './productsPage/discount'
import { AddProductPage } from './productsPage/add'
import { DetailTransactionPage } from './transactionPage/detail'
import { HistoryTransactionPage } from './transactionPage/history'
import { InstoreTransactionPage } from './transactionPage/instore'
import { EditProductPage } from './productsPage/edit'
import { CreateTransactionPage } from './transactionPage/create'
import { DetailProductPage } from './productsPage/detail'
import { ListEmployeePage } from './employeePage/list'
import { ShiftEmployeePage } from './employeePage/shift'
import { CalenderShiftEmployeePage } from './employeePage/shift/calender'
import { ScheduleEmployeePage } from './employeePage/schedule'
import { PurchaseRequestPage } from './inventoryPage/purchase/request'
import { NotFoundPage } from './notFoundPage'
import { CreatePurchaseRequestPage } from './inventoryPage/purchase/request/create'
import { UpdatePurchaseRequestPage } from './inventoryPage/purchase/request/edit'
import { PurchaseOrderPage } from './inventoryPage/purchase/order'
import { StockOpnamePage } from './inventoryPage/opname'
import { CreateStockOpnamePage } from './inventoryPage/opname/create'
import { CreatePurchaseOrderPage } from './inventoryPage/purchase/order/create'
import { SupplierPage } from './inventoryPage/supplier'
import { StockRotationPage } from './inventoryPage/stock/rotation'
import { StockMovementPage } from './inventoryPage/stock/movement'
import { CreateStockMovementPage } from './inventoryPage/stock/movement/create'
import { ProductCategoryPage } from './productsPage/category'
import { RatePlanPage } from './productsPage/rate-plan'
import { ProductCalendarPage } from './productsPage/calendar'
import { ProductAllotmentManagerPage } from './productsPage/allotment-manager'
import { DynamicPricingSettingsPage } from './productsPage/dynamic-pricing-settings'
import { TransactionActivityPage } from './otherPage/transactionActivity'
import { RoomActivityPage } from './settingPage/room/activity'
import { SettingReceiptPage } from './settingPage/receipt'
import { UnitPage } from './otherPage/satuan'
import { ReportFarmPage } from './reportPage/farm'
import { ReportExpensesPage } from './reportPage/expenses'
import { ReportCategoryPage } from './reportPage/category'
import { ReportTransactionPage } from './reportPage/transaction'
import { ReportCashierPage } from './reportPage/cashier'
import { ReportInvoicePage } from './reportPage/invoice'
import { ReportIncomeCustomerPage } from './reportPage/incomeCustomer'
import { ReportSalesPage } from './reportPage/sales'
import { ReportDeliveryOrderPage } from './reportPage/deliveryOrder'
import { ReportPresensiPage } from './reportPage/presensi'
import { ReportProfitPage } from './reportPage/profit'
import { ReportCommissionPage } from './reportPage/commission'
import { ReportVisitPage } from './reportPage/visit'
import { LockCardPage } from './lockCardPage'
import { InvoicePage } from './transactionPage/invoice'
import { CreateInvoicePage } from './transactionPage/invoice/create'
import { InvoiceDetailPage } from './transactionPage/invoice/detail'
import { EditInvoicePage } from './transactionPage/invoice/edit'
import { InvoiceInstalmentPage, TransactionInstalmentPage } from './transactionPage/instalment'
import { DeliveryOrderPage } from './transactionPage/do'
import { CreateDeliveryOrderPage } from './transactionPage/do/create'
import { DeliveryOrderDetailPage } from './transactionPage/do/detail'
import { ReturnPage } from './transactionPage/return'
import { CreateReturnPage } from './transactionPage/return/create'
import { VisitPage } from './transactionPage/visit'
import { VisitSchedulePage } from './transactionPage/visit/schedule'
import { VoucherPage } from './productsPage/voucher'
import { DynamicPricingPage } from './productsPage/dynamic'
import { DynamicDmbPricingPage } from './productsPage/dynamic-dmb'
import { ProductConnectionsPage } from './productsPage/connections'
import { CustomerPage } from './customerPage'
import CustomerFormPage from './customerPage/form'
import { NightAuditPage } from './transactionPage/night-audit'
import { ReceivePage } from './inventoryPage/receive'
import { CreateReceivePage } from './inventoryPage/receive/create'
import { SupplierQuotationPage } from './inventoryPage/purchase/quotation'
import { TerminalSettingPage } from './settingPage/terminals'

import ReportHubPage from './reportPage/hub'
import ReportRevenuePage from './reportPage/revenue'
import ReportChannelPage from './reportPage/channel'
import ReportProductPage from './reportPage/product'
import ReportPaymentMethodPage from './reportPage/paymentMethod'
import ReportRoomSalesPage from './reportPage/roomSales'
import ReportTableSalesPage from './reportPage/tableSales'
import ReportCheckinAnalysisPage from './reportPage/checkinAnalysis'
import ReportFrontOfficePage from './reportPage/frontOffice'
import ReportHousekeepingPage from './reportPage/housekeeping'
import ReportLatenessPage from './reportPage/lateness'
import ReportBreakfastPage from './reportPage/breakfast'
import ReportTaxPage from './reportPage/tax'
import ReportPrintLogPage from './reportPage/printLog'

import SmartLockLogPage from './settingPage/smartlock'
import CommissionSettingPage from './settingPage/commission'
import BankSettingPage from './settingPage/banks'
import BalancePage from './settingPage/balance'
import BillingPage from './settingPage/billing'
import RoleSettingPage from './settingPage/roles'
import ApprovalSettingPage from './settingPage/approval'
import RoomSettingPage from './settingPage/rooms'
import PaymentGatewayPage from './settingPage/payment-gateway'
import MerchantSettingPage from './settingPage/merchant'
import AttendancePage from './employeePage/attendance'
import OvertimePage from './employeePage/overtime'
import RecapPage from './employeePage/recap'
import ReprimandPage from './employeePage/reprimand'
import ActivityPage from './employeePage/activity'
import SalesMonitoringPage from './employeePage/sales'
import CommissionPage from './employeePage/commission'
import PayrollPage from './employeePage/payroll'
import PatrolPage from './employeePage/patrol'
import BreakfastListPage from './transactionPage/breakfast'
import BreakfastDetailPage from './transactionPage/breakfast/detail'
import GuestTransactionPage from './transactionPage/guest'
import OtaTransactionPage from './transactionPage/ota'

import ChannelManagerPage from './productsPage/channelManager'

import OutOfOrderPage from './housekeepingPage/ooo'
import WorkOrderPage from './housekeepingPage/ooo/workOrder'

import WarehousePage from './inventoryPage/warehouse'

import FinanceSchedulerPage from './financePage/scheduler'
import FinanceCalendarPage from './financePage/calendar'

import AssetListPage from './assetPage/list'
import AssetCategoryPage from './assetPage/category'
import AssetFormPage from './assetPage/form'
import AssetMaintenancePage from './assetPage/maintenance'
import AssetTransferPage from './assetPage/transfer'
import AssetTransferCreatePage from './assetPage/transferCreate'
import AssetViewPage from './assetPage/view'
import AssetWorkOrderPage from './assetPage/workOrder'

import MailPage from './officePage/mail'
import DispositionPage from './officePage/disposition'

import TrackerItemsPage from './trackerPage/items'
import TrackerItemCreatePage from './trackerPage/itemCreate'
import TrackerSubLocationsPage from './trackerPage/subLocations'
import TrackerTasksPage from './trackerPage/tasks'
import TrackerConsumptionPage from './trackerPage/consumption'

import FarmDashboardPage from './farmPage/dashboard'
import FarmChickInPage from './farmPage/chickIn'
import FarmDailyRecordsPage from './farmPage/dailyRecords'
import FarmFeedReceiptsPage from './farmPage/feedReceipts'
import FarmFlocksHistoryPage from './farmPage/flocksHistory'
import FarmRecordsHistoryPage from './farmPage/recordsHistory'

import TransportLayoutsPage from './transportPage/layouts'
import TransportRoutesPage from './transportPage/routes'
import TransportTripsPage from './transportPage/trips'

import XenplatformApprovalPage from './officePage/xenplatformApproval'
import TargetPage from './otherPage/target'
import StockPrintPage from './productsPage/stockPrint'
import DnaGroupPage from './homePage/dnaGroup'

import RoomChartPage from './homePage/roomChart'
import ImportTemplatePage from './otherPage/importTemplate'
import TrackerTransactionsPage from './trackerPage/transactions'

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
