import type { TamilSegment } from '@/features/converter/lib/thanglish';
import {
  type ThanglishModel,
  thanglishModels,
} from '@/features/converter/lib/thanglish-models';
import {
  type ThanglishDraft,
  trackWords,
} from '@/features/converter/lib/thanglish-occurrences';
import type {
  DecoderRequest,
  DecoderResponse,
} from '@/features/converter/lib/thanglish-worker-protocol';

type OpenWorker = (
  receive: (response: DecoderResponse) => void,
  fail: () => void
) => {
  send: (request: DecoderRequest) => void;
  close: () => void;
};

type Result = {
  draft: ThanglishDraft;
  model: ThanglishModel;
  segments: TamilSegment[];
};

type State = {
  model: ThanglishModel;
  modelStatus: 'idle' | 'loading' | 'ready' | 'failed';
  status: 'idle' | 'pending' | 'failed';
  result: Result | null;
  stale: boolean;
};

export const initialThanglishState: State = {
  model: thanglishModels[0],
  modelStatus: 'idle',
  status: 'idle',
  result: null,
  stale: false,
};

const emptyDraft: ThanglishDraft = { input: '', words: [], nextOccurrence: 0 };
const liveDelay = 250;

function keepChosenSpellings(
  segments: TamilSegment[],
  draft: ThanglishDraft,
  previous?: TamilSegment[]
) {
  const occurrences = new Map(
    draft.words.map(({ offset, occurrence }) => [offset, occurrence])
  );
  const spellings = new Map(
    previous
      ?.filter(({ chosen }) => chosen)
      .map(({ occurrence, text }) => [occurrence, text])
  );
  return segments.map((segment) => {
    const occurrence = occurrences.get(segment.offset);
    if (occurrence === undefined) return segment;
    const spelling = spellings.get(occurrence);
    return spelling && segment.choices?.includes(spelling)
      ? { ...segment, occurrence, text: spelling, chosen: true }
      : { ...segment, occurrence };
  });
}

export function createThanglishSession(
  openWorker: OpenWorker,
  onChange: (state: State) => void
) {
  let state = initialThanglishState;
  let draft = emptyDraft;
  let worker: ReturnType<OpenWorker> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let requestId = 0;
  let generation = 0;
  let pending:
    { id: number; draft: ThanglishDraft; automatic: boolean } | undefined;

  function update(changes: Partial<State>) {
    state = { ...state, ...changes };
    onChange(state);
  }

  function close() {
    clearTimeout(timer);
    pending = undefined;
    generation++;
    worker?.close();
    worker = undefined;
  }

  function activate() {
    if (worker) return;
    const currentGeneration = generation;
    function fail() {
      if (currentGeneration !== generation) return;
      close();
      update({ modelStatus: 'failed', status: 'idle' });
    }

    update({ modelStatus: 'loading' });
    try {
      worker = openWorker((response) => {
        if (currentGeneration !== generation) return;
        if (response.type === 'ready') {
          update({ modelStatus: 'ready' });
        } else if (response.type === 'load-error') {
          fail();
        } else if (response.type === 'result' && pending?.id === response.id) {
          const completed = pending.draft;
          pending = undefined;
          if (!response.segments) {
            update({ status: 'failed' });
            return;
          }
          update({
            status: 'idle',
            stale: false,
            result: {
              draft: completed,
              model: state.model,
              segments: keepChosenSpellings(
                response.segments,
                completed,
                state.result?.segments
              ),
            },
          });
        }
      }, fail);
      worker.send({ type: 'load', modelId: state.model.id });
    } catch {
      fail();
    }
  }

  function convert(next: ThanglishDraft, automatic: boolean) {
    if (pending?.draft === next) {
      if (!automatic) pending.automatic = false;
      return;
    }
    pending = undefined;
    if (!next.input) {
      update({ result: null, stale: false, status: 'idle' });
      return;
    }
    if (
      !state.stale &&
      state.modelStatus !== 'failed' &&
      state.result?.draft === next
    ) {
      update({ status: 'idle' });
      return;
    }
    activate();
    if (!worker) return;
    const id = ++requestId;
    pending = { id, draft: next, automatic };
    update({ status: 'pending' });
    try {
      worker.send({ type: 'convert', id, input: next.input });
    } catch {
      close();
      update({ modelStatus: 'failed', status: 'idle' });
    }
  }

  return {
    activate,
    deactivate() {
      close();
      update({ modelStatus: 'idle', status: 'idle' });
    },
    edit(input: string, caret: number, live: boolean) {
      draft = trackWords(draft, input, caret);
      if (!live || pending?.draft === draft) return;
      pending = undefined;
      update({ status: 'idle' });
      clearTimeout(timer);
      const next = draft;
      timer = setTimeout(() => convert(next, true), liveDelay);
    },
    cancelLive() {
      clearTimeout(timer);
      if (pending?.automatic) {
        pending = undefined;
        update({ status: 'idle' });
      }
    },
    submit(input: string) {
      clearTimeout(timer);
      draft = trackWords(draft, input, input.length);
      convert(draft, false);
    },
    changeModel(model: ThanglishModel, input: string, live: boolean) {
      if (model.id === state.model.id) return;
      close();
      update({
        model,
        stale: !!state.result,
        status: 'idle',
        modelStatus: 'idle',
      });
      activate();
      if (live) {
        draft = trackWords(draft, input, input.length);
        convert(draft, true);
      }
    },
    select(offset: number, text: string) {
      if (!state.result) return;
      update({
        result: {
          ...state.result,
          segments: state.result.segments.map((segment) =>
            segment.offset === offset && segment.choices?.includes(text)
              ? { ...segment, text, chosen: true }
              : segment
          ),
        },
      });
    },
    reset() {
      clearTimeout(timer);
      pending = undefined;
      draft = emptyDraft;
      update({ result: null, stale: false, status: 'idle' });
    },
  };
}
