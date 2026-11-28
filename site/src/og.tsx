import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { CSSProperties, ReactElement } from 'react';
import { logoPath } from '@/components/logo';

export const size = { width: 1200, height: 630 };

export const contentType = 'image/png';

// Satori reads TTF, OTF and WOFF files, but it cannot read WOFF2 files.
const inter = await readFile(join(process.cwd(), 'node_modules/@fontsource/inter/files/inter-latin-500-normal.woff'));

const ink = '#000';

const canvas: CSSProperties = { display: 'flex', width: '100%', height: '100%', background: '#fff' };

function render(card: ReactElement) {
  return new ImageResponse(card, { ...size, fonts: [{ name: 'Inter', data: inter, weight: 500 }] });
}

function glyph(width: number, viewBox: string) {
  return (
    <svg width={width} height={width} viewBox={viewBox}>
      <path fillRule="evenodd" fill={ink} d={logoPath} />
    </svg>
  );
}

export function homeCard() {
  return render(<div style={{ ...canvas, alignItems: 'center', justifyContent: 'center' }}>{glyph(72, '12 12 96 96')}</div>);
}

export function titleCard(title: string) {
  return render(
    <div style={{ ...canvas, flexDirection: 'column', justifyContent: 'space-between', padding: 64 }}>
      {/* The logo has the margin of src/app/icon.svg. */}
      {glyph(96, '-4 -4 128 128')}
      <div style={{ fontFamily: 'Inter', fontWeight: 500, fontSize: 48, letterSpacing: '-0.025em', lineHeight: 1, color: ink }}>
        {title}
      </div>
    </div>,
  );
}
