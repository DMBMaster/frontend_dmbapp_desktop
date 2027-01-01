import {
  LoginPage,
  InfoAppPage,
  LockCardPage,
  HomePage,
  RatePlanPage,
  ProductCalendarPage,
  ProductAllotmentManagerPage,
  DynamicPricingSettingsPage,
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
  CreateTransactionPage,
  DetailProductPage,
  ListEmployeePage,
  ShiftEmployeePage,
  CalenderShiftEmployeePage,
  ScheduleEmployeePage,
  PurchaseRequestPage,
  CreatePurchaseRequestPage,
  UpdatePurchaseRequestPage,
  PurchaseOrderPage,
  StockOpnamePage,
  CreateStockOpnamePage,
  CreatePurchaseOrderPage,
  SupplierPage,
  StockRotationPage,
  StockMovementPage,
  CreateStockMovementPage,
  ProductCategoryPage,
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
  ReportPrintLogPage,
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
  AttendancePage,
  OvertimePage,
  RecapPage,
  ReprimandPage,
  ActivityPage,
  SalesMonitoringPage,
  CommissionPage,
  PayrollPage,
  PatrolPage,
  BreakfastListPage,
  BreakfastDetailPage,
  GuestTransactionPage,
  OtaTransactionPage,
  ChannelManagerPage,
  OutOfOrderPage,
  WorkOrderPage,
  WarehousePage,
  FinanceSchedulerPage,
  FinanceCalendarPage,
  AssetListPage,
  AssetCategoryPage,
  AssetFormPage,
  AssetMaintenancePage,
  AssetTransferPage,
  AssetTransferCreatePage,
  AssetViewPage,
  AssetWorkOrderPage,
  MailPage,
  DispositionPage,
  TrackerItemsPage,
  TrackerItemCreatePage,
  TrackerSubLocationsPage,
  TrackerTasksPage,
  TrackerConsumptionPage,
  FarmDashboardPage,
  FarmChickInPage,
  FarmDailyRecordsPage,
  FarmFeedReceiptsPage,
  FarmFlocksHistoryPage,
  FarmRecordsHistoryPage,
  TransportLayoutsPage,
  TransportRoutesPage,
  TransportTripsPage,
  XenplatformApprovalPage,
  TargetPage,
  StockPrintPage,
  DnaGroupPage,
  RoomChartPage,
  ImportTemplatePage,
  TrackerTransactionsPage,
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
  TerminalSettingPage
} from '@renderer/pages'
import { CrashTestPage } from '@renderer/pages/crashTestPage'

export const appRoutes = [
  // =============== PUBLIC ROUTES ===============
  { path: '/login', element: <LoginPage />, active: true, protected: false },
  { path: '/xyz/info', element: <InfoAppPage />, active: true, protected: false },

  // =============== PROTECTED ROUTES ===============

  // #region - DASHBOARD
  {
    path: '/',
    element: <HomePage />,
    // element: <ExpensesPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/dashboard/frontoffice',
    element: <FrontOfficeDashboardPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  // #endregion

  //#region - EXPENSES
  {
    path: '/expenses',
    element: <ExpensesPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/expenses/detail/:id',
    element: <DetailExpensesPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/expenses/category',
    element: <ExpensesCategoryPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  // #endregion

  // #region - TRANSACTIONS
  {
    path: '/transaction/history',
    element: <HistoryTransactionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/create',
    element: <CreateTransactionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/instore',
    element: <InstoreTransactionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/detail/:id',
    element: <DetailTransactionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  // #endregion

  // #region - PRODUCTS
  {
    path: '/product/list',
    element: <ProductPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/add',
    element: <AddProductPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/edit/:id',
    element: <EditProductPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/detail/:id',
    element: <DetailProductPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/discount',
    element: <DiscountPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/invoice',
    element: <InvoicePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/invoice/create',
    element: <CreateInvoicePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/invoice/detail/:id',
    element: <InvoiceDetailPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/invoice/edit/:id',
    element: <EditInvoicePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/invoice/instalment',
    element: <InvoiceInstalmentPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/history/instalment',
    element: <TransactionInstalmentPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/do',
    element: <DeliveryOrderPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/do/create',
    element: <CreateDeliveryOrderPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/do/detail/:id',
    element: <DeliveryOrderDetailPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/return',
    element: <ReturnPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/return/create',
    element: <CreateReturnPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/visit',
    element: <VisitPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/visit/schedule',
    element: <VisitSchedulePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/voucher',
    element: <VoucherPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/dynamic',
    element: <DynamicPricingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/dynamic-dmb',
    element: <DynamicDmbPricingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/connections',
    element: <ProductConnectionsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/category',
    element: <ProductCategoryPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/rate-plan',
    element: <RatePlanPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/calendar',
    element: <ProductCalendarPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/allotment-manager',
    element: <ProductAllotmentManagerPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/dynamic-pricing-settings',
    element: <DynamicPricingSettingsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  // #endregion

  // #region - EMPLOYEES
  {
    path: '/employee/list',
    element: <ListEmployeePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/shift',
    element: <ShiftEmployeePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/shift/calendar',
    element: <CalenderShiftEmployeePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/schedule',
    element: <ScheduleEmployeePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  // #endregion

  // #region - INVENTORY
  {
    path: '/inventory/purchase/request',
    element: <PurchaseRequestPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/purchase/request/create',
    element: <CreatePurchaseRequestPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/purchase/request/edit/:id',
    element: <UpdatePurchaseRequestPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/purchase',
    element: <PurchaseOrderPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/purchase/create',
    element: <CreatePurchaseOrderPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/opname',
    element: <StockOpnamePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/opname/create',
    element: <CreateStockOpnamePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/supplier',
    element: <SupplierPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/stock',
    element: <StockRotationPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/movement',
    element: <StockMovementPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/movement/create',
    element: <CreateStockMovementPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  // #endregion

  // #region - SETTING
  {
    path: '/setting/lock-card',
    element: <LockCardPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/rooms/activity',
    element: <RoomActivityPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/receipt',
    element: <SettingReceiptPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },

  // #endregion

  // #region - REPORT
  {
    path: '/report/farm',
    element: <ReportFarmPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/expenses',
    element: <ReportExpensesPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/category',
    element: <ReportCategoryPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/transaction',
    element: <ReportTransactionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/cashier',
    element: <ReportCashierPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/invoice',
    element: <ReportInvoicePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/income-customer',
    element: <ReportIncomeCustomerPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/sales',
    element: <ReportSalesPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/do',
    element: <ReportDeliveryOrderPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/presensi',
    element: <ReportPresensiPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/profit',
    element: <ReportProfitPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/commission',
    element: <ReportCommissionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/visit',
    element: <ReportVisitPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  // #endregion

  // #region - OTHER
  {
    path: '/other/transaction/activity',
    element: <TransactionActivityPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/other/satuan',
    element: <UnitPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/customers',
    element: <CustomerPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/customers/add',
    element: <CustomerFormPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/customers/edit/:id',
    element: <CustomerFormPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/night-audit',
    element: <NightAuditPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/receive',
    element: <ReceivePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/receive/create',
    element: <CreateReceivePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/purchase/quotation',
    element: <SupplierQuotationPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/terminals',
    element: <TerminalSettingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report',
    element: <ReportHubPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/revenue',
    element: <ReportRevenuePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/channel',
    element: <ReportChannelPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/product',
    element: <ReportProductPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/payment-method',
    element: <ReportPaymentMethodPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/room-sales',
    element: <ReportRoomSalesPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/table-sales',
    element: <ReportTableSalesPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/checkin-analysis',
    element: <ReportCheckinAnalysisPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/front-office',
    element: <ReportFrontOfficePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/housekeeping',
    element: <ReportHousekeepingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/lateness',
    element: <ReportLatenessPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/breakfast',
    element: <ReportBreakfastPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/tax',
    element: <ReportTaxPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/report/print',
    element: <ReportPrintLogPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/smartlock',
    element: <SmartLockLogPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/commission',
    element: <CommissionSettingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/banks',
    element: <BankSettingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/balance',
    element: <BalancePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/billing',
    element: <BillingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/roles',
    element: <RoleSettingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/approval',
    element: <ApprovalSettingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/rooms',
    element: <RoomSettingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/rateplan',
    element: <RatePlanPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/payment-gateway',
    element: <PaymentGatewayPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/merchant',
    element: <MerchantSettingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/roles/add',
    element: <RoleSettingPage initialTab={1} />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/setting/roles/existing',
    element: <RoleSettingPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/attendance',
    element: <AttendancePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/overtime',
    element: <OvertimePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/recap',
    element: <RecapPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/reprimand',
    element: <ReprimandPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/activity',
    element: <ActivityPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/sales',
    element: <SalesMonitoringPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/commission',
    element: <CommissionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/employee/payroll',
    element: <PayrollPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/patrol',
    element: <PatrolPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/breakfast',
    element: <BreakfastListPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/breakfast/detail/:slug',
    element: <BreakfastDetailPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/guest',
    element: <GuestTransactionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/ota',
    element: <OtaTransactionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transaction/sales',
    element: <SalesMonitoringPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/channel-manager',
    element: <ChannelManagerPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/housekeeping/rooms',
    element: <RoomSettingPage housekeeping />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/housekeeping/ooo',
    element: <OutOfOrderPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/housekeeping/ooo/:slug',
    element: <WorkOrderPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/warehouse',
    element: <WarehousePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/inventory/opname/adjustment',
    element: <CreateStockOpnamePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/finance/scheduler',
    element: <FinanceSchedulerPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/finance/calendar',
    element: <FinanceCalendarPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset',
    element: <AssetListPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset/category',
    element: <AssetCategoryPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset/create',
    element: <AssetFormPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset/edit/:slug',
    element: <AssetFormPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset/maintenance',
    element: <AssetMaintenancePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset/transfer',
    element: <AssetTransferPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset/transfer/create',
    element: <AssetTransferCreatePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset/view/:slug',
    element: <AssetViewPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/asset/work-order',
    element: <AssetWorkOrderPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/office/mail/incoming',
    element: <MailPage key="incoming" type="incoming" />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/office/mail/outgoing',
    element: <MailPage key="outgoing" type="outgoing" />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/office/mail/archive',
    element: <MailPage key="document" type="document" />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/office/mail/disposition',
    element: <DispositionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/tracker/items',
    element: <TrackerItemsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/tracker/items/create',
    element: <TrackerItemCreatePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/tracker/sub-locations',
    element: <TrackerSubLocationsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/tracker/tasks',
    element: <TrackerTasksPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/tracker/consumption',
    element: <TrackerConsumptionPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/farm/dashboard',
    element: <FarmDashboardPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/farm/chick-in',
    element: <FarmChickInPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/farm/daily-records',
    element: <FarmDailyRecordsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/farm/feed-receipts',
    element: <FarmFeedReceiptsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/farm/flocks-history',
    element: <FarmFlocksHistoryPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/farm/records-history',
    element: <FarmRecordsHistoryPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transport/layouts',
    element: <TransportLayoutsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transport/routes',
    element: <TransportRoutesPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/transport/trips',
    element: <TransportTripsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/office/xenplatform-approval',
    element: <XenplatformApprovalPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/other/target',
    element: <TargetPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/product/print',
    element: <StockPrintPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/dashboard/dnagroup',
    element: <DnaGroupPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/dashboard/frontoffice/calendar',
    element: <RoomChartPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/template',
    element: <ImportTemplatePage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/tracker/transactions',
    element: <TrackerTransactionsPage />,
    active: true,
    protected: true,
    redirectTo: '/login'
  },
  {
    path: '/crash-test',
    element: <CrashTestPage />,
    protected: false,
    active: true
  }
  // #endregion

  // { path: '*', element: <NotFoundPage />, active: true, protected: false }
]
