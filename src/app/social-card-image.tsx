import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

import { siteName, socialCardSize } from '@/app/social-cards';

export async function renderSocialCard(heading: string[], isHome: boolean) {
  const logo = await readFile(
    join(process.cwd(), 'public', 'favicon', 'favicon-256x256.png')
  );
  const logoUrl = `data:image/png;base64,${logo.toString('base64')}`;

  // ImageResponse renders outside the app stylesheet. Use its light palette.
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
        height: '100%',
        padding: '58px 76px 54px',
        borderTop: '14px solid #008573',
        backgroundColor: '#f3fbf9',
        color: '#0d3d38',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse embeds the local PNG directly. */}
        <img
          src={logoUrl}
          alt=""
          width={72}
          height={72}
          style={{ borderRadius: 16 }}
        />
        <div style={{ fontSize: 33, fontWeight: 700 }}>
          {isHome ? 'Senkanthal' : siteName}
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          fontSize: 114,
          fontWeight: 700,
          letterSpacing: '-0.045em',
          lineHeight: 1.04,
        }}
      >
        {heading.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
      <div
        style={{
          display: 'flex',
          borderTop: '2px solid #cbcfcd',
          paddingTop: 22,
          color: '#5f6563',
          fontSize: 29,
        }}
      >
        tfc.senkanthal.org
      </div>
    </div>,
    socialCardSize
  );
}
