import nodemailer from 'nodemailer'
import { config } from '../config.ts'

export interface Mail {
  to: string
  subject: string
  html: string
}

export const testOutbox: Mail[] = []

const transporter = nodemailer.createTransport({
  host: config.mail.host,
  port: config.mail.port,
  secure: config.mail.port === 465,
  requireTLS: true,
  auth: { user: config.mail.username, pass: config.mail.password },
})

function getFromAddress(): string {
  if (config.mail.from.trim() !== '') {
    return config.mail.from.trim()
  }
  return config.mail.username
}

export async function sendHtml(to: string, subject: string, html: string): Promise<void> {
  if (config.isTest) {
    testOutbox.push({ to: to, subject: subject, html: html })
    return
  }
  await transporter.sendMail({ from: getFromAddress(), to: to, subject: subject, html: html })
}

export function sendHtmlInBackground(to: string, subject: string, html: string): void {
  sendHtml(to, subject, html).catch((error) => {
    console.error('Không gửi được email tới ' + to + ': ' + error.message)
  })
}

export async function sendVerifyEmail(to: string, subject: string, link: string): Promise<void> {
  const html =
    "<div style='font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #e0e0e0;border-radius:10px;'>" +
    "<h2 style='color:#333;text-align:center;'>Xác thực tài khoản</h2>" +
    "<p style='color:#555;text-align:center;'>Nhấn vào nút bên dưới để xác thực tài khoản của bạn:</p>" +
    "<div style='text-align:center;margin:30px 0;'>" +
    "<a href='" + link + "' target='_blank' rel='noopener noreferrer' " +
    "style='padding:12px 30px;background:#4CAF50;color:white;text-decoration:none;border-radius:6px;font-size:16px;font-weight:bold;display:inline-block;'>" +
    '✅ Xác thực tài khoản</a></div>' +
    "<p style='color:#999;font-size:13px;text-align:center;'>Hoặc copy link này vào trình duyệt:<br>" +
    "<a href='" + link + "' style='color:#4CAF50;'>" + link + '</a></p>' +
    "<p style='color:#999;font-size:12px;text-align:center;'>Link sẽ hết hạn sau 30 phút.</p>" +
    "<p style='color:#999;font-size:12px;text-align:center;'>Nếu bạn không đăng ký tài khoản, vui lòng bỏ qua email này.</p>" +
    '</div>'
  await sendHtml(to, subject, html)
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function buildOtpBody(shopName: string, otp: string): string {
  return (
    "<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;'>" +
    "<div style='background:#0F2A43;color:#ffffff;padding:16px 24px;'>" +
    "<div style='font-size:20px;font-weight:bold;'>" + escapeHtml(shopName) + '</div>' +
    "<div style='font-size:14px;'>Mã xác nhận OTP</div></div>" +
    "<div style='padding:24px;color:#333333;font-size:14px;'>" +
    '<p>Mã OTP đặt lại mật khẩu của bạn là:</p>' +
    "<p style='text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;color:#0F2A43;'>" + escapeHtml(otp) + '</p>' +
    '<p>Mã có hiệu lực trong 2 phút. Không chia sẻ mã này cho bất kỳ ai.</p>' +
    "<p style='color:#999999;font-size:12px;'>Email tự động, vui lòng không trả lời.</p></div></div>"
  )
}

export async function sendOtpEmail(to: string, otp: string): Promise<void> {
  await sendHtml(to, '[' + config.shop.name + '] Mã xác nhận OTP', buildOtpBody(config.shop.name, otp))
}
