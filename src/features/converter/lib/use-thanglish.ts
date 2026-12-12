import { useEffect, useState } from 'react';

import {
  createThanglishSession,
  initialThanglishState,
} from '@/features/converter/lib/thanglish-session';
import type { DecoderResponse } from '@/features/converter/lib/thanglish-worker-protocol';

export function useThanglish(active: boolean) {
  const [state, setState] = useState(initialThanglishState);
  const [session] = useState(() =>
    createThanglishSession((receive, fail) => {
      const worker = new Worker(
        new URL('./thanglish.worker.ts', import.meta.url),
        {
          type: 'module',
        }
      );
      worker.onmessage = ({ data }: MessageEvent<DecoderResponse>) =>
        receive(data);
      worker.onerror = fail;
      return {
        send: (request) => worker.postMessage(request),
        close: () => worker.terminate(),
      };
    }, setState)
  );

  useEffect(() => {
    if (!active) return;
    session.activate();
    return session.deactivate;
  }, [active, session]);

  return { ...state, ...session };
}
