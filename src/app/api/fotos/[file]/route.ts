import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export async function GET(_req: Request, { params }: { params: { file: string } }) {
  // path traversal guard: só nome de arquivo simples
  const name = path.basename(params.file);
  if (name !== params.file) return new NextResponse('inválido', { status: 400 });
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  const f = path.join(dataDir, 'uploads', name);
  if (!fs.existsSync(f)) return new NextResponse('não encontrada', { status: 404 });
  const ext = name.split('.').pop() || '';
  return new NextResponse(fs.readFileSync(f), {
    headers: { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'private, max-age=86400' }
  });
}
