import { mkdir } from 'node:fs/promises';

import { matchesOcrAsset } from '@/features/converter/ocr/assets';
import { ocrAssets } from '@/features/converter/ocr/manifest';

const { dictionary, detection, recognition } = ocrAssets.files;
const assets = await Promise.all(
  [dictionary, detection, recognition].map(async (asset) => {
    const response = await fetch(asset.source);
    if (!response.ok)
      throw new Error(
        `Could not download ${asset.source}: HTTP ${response.status}`
      );
    let bytes = await response.arrayBuffer();
    if (asset === dictionary) {
      const yaml = Bun.YAML.parse(new TextDecoder().decode(bytes)) as {
        PostProcess?: { character_dict?: unknown };
      };
      const characters = yaml.PostProcess?.character_dict;
      if (!Array.isArray(characters))
        throw new Error('The upstream model dictionary is missing.');
      bytes = new TextEncoder().encode(
        `${JSON.stringify(characters, null, 2)}\n`
      ).buffer;
    }
    if (!(await matchesOcrAsset(bytes, asset)))
      throw new Error(`Checksum or size mismatch at ${asset.source}`);
    return { bytes, path: `public${asset.path}` };
  })
);
await mkdir(`public${ocrAssets.modelPath}`, { recursive: true });
await Promise.all(assets.map(({ bytes, path }) => Bun.write(path, bytes)));
