import type { Router } from 'express'
import { addressRoutes } from './addressRoutes.ts'
import { adminOrderRoutes } from './adminOrderRoutes.ts'
import { adminProductRoutes } from './adminProductRoutes.ts'
import { adminUserRoutes } from './adminUserRoutes.ts'
import { assemblyRoutes } from './assemblyRoutes.ts'
import { authRoutes } from './authRoutes.ts'
import { cartRoutes } from './cartRoutes.ts'
import { cashShiftRoutes } from './cashShiftRoutes.ts'
import { catalogRoutes } from './catalogRoutes.ts'
import { categoryRoutes } from './categoryRoutes.ts'
import { counterOrderRoutes } from './counterOrderRoutes.ts'
import { customerProfileRoutes } from './customerProfileRoutes.ts'
import { dashboardRoutes } from './dashboardRoutes.ts'
import { favouriteRoutes } from './favouriteRoutes.ts'
import { messageRoutes } from './messageRoutes.ts'
import { notificationRoutes } from './notificationRoutes.ts'
import { orderRoutes } from './orderRoutes.ts'
import { overviewRoutes } from './overviewRoutes.ts'
import { paymentReceiptRoutes } from './paymentReceiptRoutes.ts'
import { pcBuilderRoutes } from './pcBuilderRoutes.ts'
import { procurementRoutes } from './procurementRoutes.ts'
import { profileRoutes } from './profileRoutes.ts'
import { quoteRoutes } from './quoteRoutes.ts'
import { reviewRoutes } from './reviewRoutes.ts'
import { settingsRoutes } from './settingsRoutes.ts'
import { staffChatRoutes } from './staffChatRoutes.ts'
import { stockReceiptRoutes } from './stockReceiptRoutes.ts'
import { supplierRoutes } from './supplierRoutes.ts'
import { supplierExcelRoutes } from './supplierExcelRoutes.ts'
import { todoRoutes } from './todoRoutes.ts'
import { vnpayRoutes } from './vnpayRoutes.ts'
import { voucherRoutes } from './voucherRoutes.ts'
import { warrantyRoutes } from './warrantyRoutes.ts'

export const routers: Router[] = [
  supplierExcelRoutes,
  supplierRoutes,
  authRoutes,
  profileRoutes,
  addressRoutes,
  notificationRoutes,
  messageRoutes,
  staffChatRoutes,
  settingsRoutes,
  adminUserRoutes,
  catalogRoutes,
  categoryRoutes,
  reviewRoutes,
  favouriteRoutes,
  cartRoutes,
  voucherRoutes,
  adminProductRoutes,
  orderRoutes,
  adminOrderRoutes,
  quoteRoutes,
  vnpayRoutes,
  counterOrderRoutes,
  procurementRoutes,
  assemblyRoutes,
  stockReceiptRoutes,
  paymentReceiptRoutes,
  cashShiftRoutes,
  todoRoutes,
  warrantyRoutes,
  customerProfileRoutes,
  overviewRoutes,
  dashboardRoutes,
  pcBuilderRoutes,
]
