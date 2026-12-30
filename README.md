# Traduction multilinguas

Type a sentence in any language and get it in 13 languages, drawn as a network with three layers:

| Sentence | Middle layer | Last layer |
|---|---|---|
| your text | Greek | |
| | Latin | Portuguese, Spanish, Italian, French, Romanian |
| | German | English, Dutch |
| | Russian | Polish, Ukrainian |

The arrows show which languages are related. Every translation is made directly from your sentence.

## Run

Open `index.html` in a browser. No install, no account, no key.

## Translations

They come from [MyMemory](https://mymemory.translated.net/doc/spec.php), a free public service.

- 5,000 characters a day, and each sentence counts once per language.
- For 50,000 a day, put your email in `EMAIL` at the top of `script.js`.
- 500 characters at most per search (about 250 in Russian).
- The text goes to a public service, so do not send anything private.

Smaller text under a translation shows other possible translations, when MyMemory has them.

Latin is the weakest language of the service, so check it before using it. For a sentence written in Latin, choose "Latina" in the menu instead of "Detect language".

## History

Each sentence you translate is saved with its 13 translations, and the History tab shows them in a table, newest first.

- The database (IndexedDB) lives in your browser: nothing extra is sent anywhere, and another browser or computer has its own list.
- The copy opened from your computer and the one published online also have separate lists.
- A repeated sentence updates its entry. A language that failed shows "–" until you translate the sentence again.
- Clearing the browser data for the site erases the history.

## Pronunciation

The speaker button next to each language reads the translation aloud with the voices of your browser. The list depends on the browser and computer: a faded button means there is no voice for that language. Microsoft Edge usually has the most. Latin is read by an Italian voice.

## Theme

The button at the top switches between dark and light. The first visit follows the theme of your computer.

## Files

- `index.html`: page structure
- `style.css`: design
- `script.js`: requests, arrows, history and voices
- `fonts/`: Unbounded, Golos Text and Geologica (SIL Open Font License)
