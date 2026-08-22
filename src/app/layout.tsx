import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'CavFoxy Ink — Precificação',
  description: 'Precificação de tatuagem',
  manifest: '/manifest.json'
};

export const viewport: Viewport = {
  themeColor: '#141418',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen pb-24">
        <header className="sticky top-0 z-20 bg-tinta/90 backdrop-blur border-b border-[#2E2E36]">
          <div className="mx-auto max-w-2xl px-4 py-3 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-papel">
              <span aria-hidden className="inline-block h-6 w-6 rounded-full bg-fox text-white text-sm leading-6 text-center">🦊</span>
              CavFoxy
            </Link>
            <nav className="flex items-center gap-1 text-sm font-semibold">
              <Link href="/" className="px-3 py-2 rounded-lg hover:bg-carvao">Projetos</Link>
              <Link href="/materiais" className="px-3 py-2 rounded-lg hover:bg-carvao">Materiais</Link>
              <Link href="/config" className="px-3 py-2 rounded-lg hover:bg-carvao">Ajustes</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-5">{children}</main>
      </body>
    </html>
  );
}
