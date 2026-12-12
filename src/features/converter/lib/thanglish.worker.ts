import type {
  ThanglishDecoder,
  ThanglishModelId,
} from '@/features/converter/lib/thanglish-models';
import {
  createDecoderEndpoint,
  type DecoderRequest,
} from '@/features/converter/lib/thanglish-worker-protocol';

const loaders: Record<ThanglishModelId, () => Promise<ThanglishDecoder>> = {
  lekhani: async () =>
    (await import('@/features/converter/lib/lekhani-decoder')).loadLekhani(),
};

const handle = createDecoderEndpoint(
  async (id) => {
    if (!Object.hasOwn(loaders, id))
      throw new Error(`Unknown Thanglish model: ${id}`);
    return loaders[id as ThanglishModelId]();
  },
  (response) => self.postMessage(response)
);

self.addEventListener('message', ({ data }: MessageEvent<DecoderRequest>) => {
  void handle(data);
});
