import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  const file = path.join(dataDir, 'tentativas-negadas.csv');
  if (!fs.existsSync(file)) {
    return new NextResponse('data_hora;email;nome\n', {
      headers: { 'Content-Type': 'text/csv; charset=utf-8' }
    });
  }
  return new NextResponse(fs.readFileSync(file, 'utf8'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="tentativas-negadas.csv"'
    }
  });
}
