import { cp, mkdir } from 'node:fs/promises';

import { matchesOcrAsset } from '@/features/converter/ocr/assets';
import {
  ocrAssets,
  pdfAssetBase,
  pdfRuntimeVersion,
} from '@/features/converter/ocr/manifest';

const output = 'public/ocr-runtime';
const wasm = Bun.file(
  `node_modules/onnxruntime-web/dist/${ocrAssets.wasmFile}`
);
const bytes = await wasm.arrayBuffer();
if (!(await matchesOcrAsset(bytes, ocrAssets.files.wasm))) {
  throw new Error(
    'The installed ONNX Runtime WASM does not match the OCR manifest.'
  );
}
await mkdir(`${output}/${ocrAssets.runtimeVersion}`, { recursive: true });
await Bun.write(`public${ocrAssets.files.wasm.path}`, bytes);

const entry = 'src/features/converter/ocr';
const build = await Bun.build({
  entrypoints: [`${entry}/ocr.worker.ts`, `${entry}/offline.worker.ts`],
  outdir: output,
  format: 'esm',
  target: 'browser',
  minify: true,
});
if (!build.success)
  throw new AggregateError(build.logs, 'Could not build the OCR workers.');
const offline = build.outputs.find(({ path }) =>
  path.endsWith('offline.worker.js')
);
if (!offline) throw new Error('Could not find the built OCR service worker.');
await Bun.write(`public${ocrAssets.serviceWorker}`, offline);

const pdfPackage = 'node_modules/pdfjs-dist';
const pdfMetadata = await Bun.file(`${pdfPackage}/package.json`).json();
if (pdfMetadata.version !== pdfRuntimeVersion) {
  throw new Error(
    'The installed PDF.js version does not match the OCR asset paths.'
  );
}
const pdfOutput = `public${pdfAssetBase}`;
await mkdir(pdfOutput, { recursive: true });
const modules = ['pdf.min.mjs', 'pdf.worker.min.mjs', 'pdf.renderer.min.mjs'];
await Promise.all([
  ...modules.map((name) =>
    cp(`${pdfPackage}/legacy/build/${name}`, pdfOutput + name)
  ),
  ...['cmaps', 'standard_fonts', 'wasm', 'iccs'].map((name) =>
    cp(`${pdfPackage}/${name}`, pdfOutput + name, { recursive: true })
  ),
  cp(`${pdfPackage}/LICENSE`, pdfOutput + 'LICENSE'),
]);
const runtimeFiles = Array.from(
  new Bun.Glob('**/*').scanSync({ cwd: pdfOutput, onlyFiles: true })
)
  .map((name) => name.replaceAll('\\', '/'))
  .filter((name) => !name.includes('LICENSE') && name !== 'assets.json')
  .sort();
await Bun.write(pdfOutput + 'assets.json', JSON.stringify(runtimeFiles));
