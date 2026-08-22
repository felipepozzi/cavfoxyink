import { NextResponse } from 'next/server';
import withAuth from 'next-auth/middleware';

// Em dev local não exige login (Docker/produção sempre roda com NODE_ENV=production)
export default process.env.NODE_ENV === 'production' ? withAuth : () => NextResponse.next();

export const config = {
  matcher: [
    // Protege tudo, exceto login, rotas do next-auth e assets estáticos
    '/((?!entrar|api/auth|_next/static|_next/image|manifest.json|icon.svg|icon-512.png|favicon.ico).*)'
  ]
};
