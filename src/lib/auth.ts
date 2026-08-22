import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import fs from 'fs';
import path from 'path';

const allowed = (process.env.ALLOWED_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const deniedCsv = path.join(dataDir, 'tentativas-negadas.csv');

function logDenied(email: string, name?: string | null) {
  try {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    if (!fs.existsSync(deniedCsv)) {
      fs.writeFileSync(deniedCsv, 'data_hora;email;nome\n');
    }
    const now = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    const safe = (s: string) => s.replace(/[;\n\r]/g, ' ');
    fs.appendFileSync(deniedCsv, `${now};${safe(email)};${safe(name || '')}\n`);
  } catch (e) {
    console.error('Falha ao registrar tentativa negada:', e);
  }
}

async function alertTelegram(email: string, name?: string | null) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return; // alerta desativado
  const now = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const text =
    `🚫 *CavFoxy Ink* — acesso negado\n` +
    `📧 ${email}\n` +
    (name ? `👤 ${name}\n` : '') +
    `🕐 ${now}`;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
      signal: AbortSignal.timeout(4000)
    });
  } catch (e) {
    console.error('Falha ao enviar alerta Telegram:', e);
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || ''
    })
  ],
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 90 }, // 90 dias
  pages: { signIn: '/entrar', error: '/entrar' },
  callbacks: {
    async signIn({ user }) {
      const email = user.email?.toLowerCase();
      // Sem whitelist configurada = ninguém entra (fail-safe)
      const ok = !!email && allowed.includes(email);
      if (!ok && email) {
        logDenied(email, user.name);
        await alertTelegram(email, user.name);
      }
      return ok;
    }
  }
};
