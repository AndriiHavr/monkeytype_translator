# Translate Bubble for Monkeytype

Translate Bubble is a Chrome extension that shows a quick translation above the active word while you type on Monkeytype.

It is designed for people who practice both English and touch typing: when an unfamiliar word appears, you can glance at its most common translation without leaving the test, opening another tab, or breaking your typing rhythm.

![How Translate Bubble works](store-assets/how-it-works-comic-en.png)

## Why it exists

Typing practice in a non-native language often creates a small but annoying choice:

- ignore an unfamiliar word and keep typing;
- or stop the test, open a translator, copy the word, read the result, and return.

Translate Bubble removes that interruption. It prepares translations ahead of the active word and displays one concise meaning exactly where your attention already is.

## Features

- Shows one primary translation above the active Monkeytype word.
- Preloads translations for upcoming words with a priority queue.
- Sends one word per translation request to avoid mixed or misaligned results.
- Uses a small built-in English–Ukrainian dictionary for instant common-word lookups.
- Uses Chrome's on-device Translator API for words outside the built-in dictionary.
- Stores completed translations locally in IndexedDB.
- Works without a proxy server or an external translation backend.
- Adapts the bubble, settings menu, and toolbar icon to the active Monkeytype theme.
- Lets you customize text size, distance, colors, and normal/bold/italic styling.
- Includes a master switch that pauses translation without disabling the extension in Chrome.
- Supports multiple source and target language selections when the required Chrome language pack is available.

## A realistic learning note

An instant translation is useful for maintaining flow and understanding a word in the moment. It does **not** guarantee that the word will be remembered later.

Translate Bubble should be treated as a lightweight contextual hint, not as a complete vocabulary-learning system. For long-term retention, combine typing practice with active recall, repeated exposure, or spaced-repetition tools.

## Requirements

- Google Chrome 138 or newer.
- Desktop Chrome; the built-in Translator API is not available on mobile Chrome.
- A one-time language-pack download may be required for each language pair.

The built-in core dictionary works immediately. All translation processing and cached results remain on the user's device.

## Local installation

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the repository root — the folder containing `manifest.json`.
6. Open the extension menu, choose the language pair, and prepare the local translator if requested.
7. Reload `https://monkeytype.com` after installing or updating the extension.

## How it works

```text
Monkeytype DOM
  → word scanner
  → priority translation queue
  → built-in core dictionary
  → IndexedDB cache
  → Chrome on-device Translator
  → themed translation bubble
```

The extension prepares translations before a word becomes active. When the user reaches that word, displaying the bubble is normally a local lookup rather than a new network operation.

## Project structure

```text
src/
├── background/
│   ├── index.js              # message routing
│   ├── translator.js         # dictionary and Chrome Translator
│   ├── cache.js              # IndexedDB persistence
│   └── theme-icon.js         # dynamic toolbar icon generation
├── content/
│   ├── index.js              # Monkeytype DOM integration
│   ├── translation-queue.js  # lookup priority and concurrency
│   ├── popup.js              # bubble behavior, position, and theme
│   └── popup.css
├── data/
│   └── core-dictionary.js
├── options/
│   ├── options.html
│   ├── options.js
│   ├── options.css
│   └── ui-state.js
└── shared/
    └── defaults.js

tests/
├── content-enabled.test.js
├── options-enabled.test.js
└── theme-icon.test.js
```

Each module has one main responsibility. The core dictionary can be expanded without changing the queue, cache, or interface.

## Tests

The project uses Node's built-in test runner and requires no test dependencies.

```bash
npm test
```

The current tests cover:

- hiding the bubble and clearing translations when the extension is paused;
- starting safely in a disabled state;
- blocking and restoring settings-menu interaction;
- parsing Monkeytype theme colors;
- tinting the dynamic toolbar icon while removing its static dark background.

## Current MVP limitations

- The built-in dictionary does not cover every Monkeytype word list.
- Each word is translated independently; quote and custom-text modes do not yet use sentence context.
- A single primary meaning is shown intentionally to reduce visual distraction.
- The interface and translation quality have been tested primarily with English-to-Ukrainian typing.
- Browser support is currently centered on desktop Chrome because the extension depends on Chrome's built-in Translator API.

## Privacy

The extension has no external backend and does not send typed words, settings, or cached translations to the developer. See [PRIVACY.md](PRIVACY.md) for details.

## Disclaimer

Translate Bubble is an independent, unofficial extension. It is not affiliated with or endorsed by Monkeytype.

## License

MIT
