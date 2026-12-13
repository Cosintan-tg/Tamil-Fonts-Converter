# Tamil Fonts Converter

Convert text between Tamil Unicode and legacy fonts such as Bamini, TAB, TAM, and TSCII. Conversion runs in your browser.

[Open Tamil Fonts Converter](https://tfc.senkanthal.org)

## How to use it

1. Search for a font or a pair such as **Bamini to Unicode**.
2. Choose **From** for the font you have and **To** for the font you want.
3. Paste or type your text, then select **Convert**. Use **Copy** to copy the result.

Try `fp fh f` from Bamini to Unicode. The result is `கி கா க`.

Choose **Thanglish (Roman Tamil)** in **From** to transliterate text in your
browser. Select a Tamil word in the result or preview to choose another
spelling. **Copy** uses the selected **To** encoding. The model runs locally.
[Udgam Labs' Lekhani model, license, and notices](public/lekhani/README.md)

The search bar works with **Ctrl+K** or **⌘K**. You can bookmark a conversion pair. Shared URLs contain the font names only.

## Tamil OCR

Open **OCR** in the header to extract editable Tamil and English from a JPEG,
PNG, WebP, or scanned PDF. Files stay in the browser. Extract one PDF page or all
pages in order, with progress and cancellation. Edit, copy, download, or send
the Unicode result to the font converter.

Download the OCR files while connected. When the tool says **Ready offline**,
bookmark `/ocr` to reopen it offline in the same browser profile. See [OCR model,
storage, limits, and benchmark details](docs/OCR.md).

## Run locally

Install [Bun](https://bun.sh/) using the version in [`.bun-version`](.bun-version).

```sh
bun install --frozen-lockfile
bun --bun run dev
```

Open [localhost:3000](http://localhost:3000). To run the same checks as CI, use:

```sh
bun --bun run --sequential lint format:check typecheck test knip build
```

Run `bun --bun run start` after a build to preview the production app. Next.js downloads Geist during the build and serves the font from the app.

## Project layout

| Path                      | Purpose                                                 |
| ------------------------- | ------------------------------------------------------- |
| `src/app/`                | Next.js routes, metadata, and site styles               |
| `src/features/converter/` | Font search, directories, editor, conversion, and tests |
| `src/components/`         | Shared site components and shadcn Base UI primitives    |
| `public/favicon/`         | Browser and install icons from Senkanthal               |

The app uses the published [Tamil Language Tools and Assets](https://github.com/senkanthal/Tamil-Language-Tools-and-Assets) mapping tables. See [AGENTS.md](AGENTS.md) for development conventions.
