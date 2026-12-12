import { expect, test } from 'bun:test';

import {
  convertText,
  encodeTamil,
} from '@/features/converter/lib/convert-text';
import type { ThanglishDecoder } from '@/features/converter/lib/thanglish-models';
import {
  createThanglishSession,
  initialThanglishState,
} from '@/features/converter/lib/thanglish-session';
import {
  createDecoderEndpoint,
  type DecoderRequest,
} from '@/features/converter/lib/thanglish-worker-protocol';

const fakeModel = { id: 'fixture', name: 'Fixture', version: '0.0.0' };
const primary: ThanglishDecoder = { candidates: () => ['என்ன', 'என்னா', 'எண்ண'] };
const secondary: ThanglishDecoder = { candidates: () => ['என', 'என்னா', 'என்ன'] };

function fixture(
  loadSecondary: () => Promise<ThanglishDecoder> = async () => secondary
) {
  const trace: { modelId: string; request: DecoderRequest }[] = [];
  let state = initialThanglishState;
  let releaseOldResult: (() => void) | undefined;
  let holdOldResult = false;

  const session = createThanglishSession(
    (receive) => {
      let modelId: string;
      const handle = createDecoderEndpoint(
        async (id) => (id === fakeModel.id ? loadSecondary() : primary),
        (response) => {
          if (
            modelId === 'lekhani' &&
            response.type === 'result' &&
            holdOldResult
          ) {
            releaseOldResult = () => receive(response);
          } else {
            receive(response);
          }
        }
      );
      return {
        send(request) {
          if (request.type === 'load') modelId = request.modelId;
          trace.push({ modelId, request });
          void handle(request);
        },
        // Model a reply that was queued just before worker termination.
        close() {},
      };
    },
    (next) => {
      state = next;
    }
  );

  return {
    session,
    trace,
    state: () => state,
    output: () => state.result?.segments.map(({ text }) => text).join(''),
    holdOldResult: () => {
      holdOldResult = true;
    },
    releaseOldResult: () => {
      if (!releaseOldResult)
        throw new Error('The old decoder did not queue a response');
      releaseOldResult();
    },
  };
}

test('manual model changes wait for Convert and only retain choices the new decoder offers', async () => {
  const test = fixture();
  const input = 'enna enna enna enna';

  test.session.activate();
  expect(test.state().modelStatus).toBe('loading');
  test.session.submit(input);
  await Bun.sleep(0);
  test.session.select(5, 'என்னா');
  test.session.select(10, 'எண்ண');
  test.session.select(15, 'என்ன');
  expect(test.output()).toBe('என்ன என்னா எண்ண என்ன');

  test.holdOldResult();
  test.session.submit(`${input}!`);
  await Bun.sleep(0);
  test.session.changeModel(fakeModel, input, false);
  await Bun.sleep(0);
  expect(test.state().modelStatus).toBe('ready');
  expect(test.state().stale).toBe(true);
  expect(test.state().result?.model.id).toBe('lekhani');
  expect(
    test.trace
      .filter(({ modelId }) => modelId === fakeModel.id)
      .map(({ request }) => request.type)
  ).toEqual(['load']);

  test.session.submit(input);
  await Bun.sleep(0);
  expect(test.output()).toBe('என என்னா என என்ன');
  expect(test.state().stale).toBe(false);
  expect(test.state().result?.model.id).toBe(fakeModel.id);
  test.releaseOldResult();
  expect(test.output()).toBe('என என்னா என என்ன');

  const encoded = encodeTamil(test.output()!, 'Bamini').output;
  expect(convertText(encoded, 'Bamini', 'Unicode')).toBe('என என்னா என என்ன');
});

test('live model changes refresh automatically and a load failure never changes the selected model', async () => {
  const loading = Promise.withResolvers<ThanglishDecoder>();
  let attempts = 0;
  const test = fixture(() =>
    ++attempts === 1 ? loading.promise : Promise.resolve(secondary)
  );

  test.session.submit('enna');
  await Bun.sleep(0);
  test.session.changeModel(fakeModel, 'enna', true);
  expect(test.state().modelStatus).toBe('loading');
  expect(test.trace.at(-1)?.request).toMatchObject({
    type: 'convert',
    input: 'enna',
  });
  loading.reject(new Error('Fixture asset failed to load'));
  await Bun.sleep(0);
  expect(test.state().model).toEqual(fakeModel);
  expect(test.state().modelStatus).toBe('failed');
  expect(test.state().stale).toBe(true);
  expect(test.output()).toBe('என்ன');
  expect(
    test.trace
      .filter(({ request }) => request.type === 'load')
      .map(({ modelId }) => modelId)
  ).toEqual(['lekhani', fakeModel.id]);

  test.session.edit('enna!', 5, true);
  await Bun.sleep(300);
  expect(test.state().modelStatus).toBe('ready');
  expect(test.state().stale).toBe(false);
  expect(test.output()).toBe('என!');
  expect(attempts).toBe(2);
});
