import { existsSync } from 'node:fs'

const envFile = new URL('../.env', import.meta.url)
if (process.env.NODE_ENV !== 'test' && existsSync(envFile)) {
  process.loadEnvFile(envFile)
}

function read(name: string, defaultValue: string): string {
  const value = process.env[name]
  if (value === undefined || value === '') {
    return defaultValue
  }
  return value
}

export const config = {
  isTest: process.env.NODE_ENV === 'test',
  port: Number(read('PORT', '8080')),
  db: {
    host: read('DB_HOST', 'localhost'),
    port: Number(read('DB_PORT', '3306')),
    name: read('DB_NAME', 'sales_shop1'),
    user: read('DB_USER', 'root'),
    password: read('DB_PASSWORD', ''),
  },
  jwtSecret: read('JWT_SECRET', ''),
  frontendUrl: read('FRONTEND_URL', 'http://localhost:5173'),
  backendUrl: read('BACKEND_URL', 'http://localhost:8080'),
  cloudinary: {
    cloudName: read('CLOUDINARY_CLOUD_NAME', ''),
    apiKey: read('CLOUDINARY_API_KEY', ''),
    apiSecret: read('CLOUDINARY_API_SECRET', ''),
  },
  mail: {
    host: read('MAIL_HOST', 'smtp.gmail.com'),
    port: Number(read('MAIL_PORT', '587')),
    username: read('MAIL_USERNAME', ''),
    password: read('MAIL_PASSWORD', ''),
    from: read('MAIL_FROM', ''),
  },
  googleClientId: read('GOOGLE_CLIENT_ID', ''),
  vnpay: {
    tmnCode: read('VNPAY_TMN_CODE', ''),
    hashSecret: read('VNPAY_HASH_SECRET', ''),
    payUrl: read('VNPAY_PAY_URL', 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'),
    returnUrl: read('VNPAY_RETURN_URL', 'http://localhost:8080/api/payments/vnpay/return'),
  },
  shop: {
    name: read('SHOP_NAME', 'NeonRig'),
    shippingFee: Number(read('SHOP_SHIPPING_FEE', '30000')),
    freeShipThreshold: Number(read('SHOP_FREE_SHIP_THRESHOLD', '500000')),
    lowStockThreshold: Number(read('SHOP_LOW_STOCK_THRESHOLD', '10')),
    bankName: read('SHOP_BANK_NAME', 'VCB'),
    bankAccount: read('SHOP_BANK_ACCOUNT', '0123456789'),
    bankOwner: read('SHOP_BANK_OWNER', 'SALE PROJECT'),
  },
}
