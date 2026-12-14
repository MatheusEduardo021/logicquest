import nodemailer from 'nodemailer'
export function smtpConfigured() {
  return Boolean(process.env.SMTP_URL && process.env.MAIL_FROM)
}
export async function sendResetMail(to: string, link: string) {
  const smtp = new URL(process.env.SMTP_URL!)
  if (!['smtp:', 'smtps:'].includes(smtp.protocol))
    throw new Error('Protocolo SMTP inválido.')
  if (
    smtp.protocol === 'smtp:' &&
    !['localhost', '127.0.0.1', '[::1]'].includes(smtp.hostname)
  )
    smtp.searchParams.set('requireTLS', 'true')
  const transport = nodemailer.createTransport(smtp.href)
  await transport.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: 'LogicQuest · Redefinição de senha',
    text:
      'Para escolher uma nova senha, abra este link em até 15 minutos:\n\n' +
      link +
      '\n\nSe você não fez o pedido, ignore esta mensagem.',
  })
}
