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
