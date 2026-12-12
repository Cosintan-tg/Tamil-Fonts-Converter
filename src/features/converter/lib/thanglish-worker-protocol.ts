import {
  type TamilSegment,
  transliterate,
} from '@/features/converter/lib/thanglish';
import type { ThanglishDecoder } from '@/features/converter/lib/thanglish-models';

export type DecoderRequest =
  | { type: 'load'; modelId: string }
  | { type: 'convert'; id: number; input: string };

export type DecoderResponse =
  | { type: 'ready' | 'load-error' }
  | { type: 'result'; id: number; segments: TamilSegment[] | null };

export function createDecoderEndpoint(
  load: (modelId: string) => Promise<ThanglishDecoder>,
  reply: (response: DecoderResponse) => void
) {
  let decoder: Promise<ThanglishDecoder> | undefined;

  return async (request: DecoderRequest) => {
    if (request.type === 'load') {
      try {
        decoder = load(request.modelId);
        await decoder;
        reply({ type: 'ready' });
      } catch {
        reply({ type: 'load-error' });
      }
      return;
    }

    let segments: TamilSegment[] | null = null;
    try {
      if (decoder) segments = transliterate(request.input, await decoder);
    } catch {
      // Conversion errors are reported for this request's selected decoder.
    }
    reply({ type: 'result', id: request.id, segments });
  };
}
