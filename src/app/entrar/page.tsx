'use client';

import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function LoginCard() {
  const params = useSearchParams();
  const error = params.get('error');

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-sm space-y-5 text-center">
        <div className="space-y-1">
          <p className="text-5xl" aria-hidden>🦊</p>
          <h1 className="text-2xl font-bold">CavFoxy Ink</h1>
          <p className="text-cinza">Precificação de tatuagem</p>
        </div>

        <div className="stitch-fox bg-carvao p-6 space-y-4">
          {error === 'AccessDenied' && (
            <p className="text-sm text-red-400 bg-red-950/40 rounded-xl p-3">
              Esta conta Google não tem acesso. Fale com o administrador.
            </p>
          )}
          {error && error !== 'AccessDenied' && (
            <p className="text-sm text-red-400 bg-red-950/40 rounded-xl p-3">
              Não foi possível entrar. Tente novamente.
            </p>
          )}
          <button className="btn-primary w-full" onClick={() => signIn('google', { callbackUrl: '/' })}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
              <path fill="#fff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
              <path fill="#fff" opacity=".8" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
              <path fill="#fff" opacity=".6" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"/>
              <path fill="#fff" opacity=".9" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z"/>
            </svg>
            Entrar com Google
          </button>
          <p className="text-xs text-cinza">Acesso restrito. Somente contas autorizadas.</p>
        </div>
      </div>
    </div>
  );
}

export default function EntrarPage() {
  return (
    <Suspense>
      <LoginCard />
    </Suspense>
  );
}
