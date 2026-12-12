# Lekhani Tamil assets

The converter uses Udgam Labs LLP's Lekhani 1.3.0 in a browser worker. The
runner and model weights are Apache-2.0. The Tamil word list is CC0-1.0.
The original [LICENSE](./LICENSE) and [NOTICE](./NOTICE) accompany the assets.

Upstream revision
[5af65e6170e9a583cc76a645c7230f345bcb856b](https://huggingface.co/udgamlabs/Lekhani/tree/5af65e6170e9a583cc76a645c7230f345bcb856b).
The files are unmodified. The runner lives in
`src/features/converter/lib/vendor/translit.js` and is bundled into the app's
worker. The four Tamil assets are served from this directory. The checked
SHA-256 values come from the pinned [upstream config](https://huggingface.co/udgamlabs/Lekhani/blob/5af65e6170e9a583cc76a645c7230f345bcb856b/config.json).

| Upstream file         | SHA-256                                                            |
| --------------------- | ------------------------------------------------------------------ |
| `translit.js`         | `a13917d45b9f6884cdc3e137d173e67511874e301638bf49403fa2aaa308b1c3` |
| `tamil/model.q4.gz`   | `0f715e173370265b357c11bbf3890a00431e957077dddbc14d267ef58ab1a35b` |
| `tamil/model.json.gz` | `5450baa92595c99c7ef9c78327b43e68db77b832a7a21cebc3da150cf1c1299a` |
| `tamil/words.bin.gz`  | `29f766cf2199eda8677b9c976d4740f536f8112e26bf98738ce52302dca04797` |
| `tamil/rerank.json`   | `5831c3eafeefecb7b150f0c1b0ec7ec9e2da92f22c436a1cbd17ff42b55e8e1c` |
