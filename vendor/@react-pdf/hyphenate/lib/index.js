/**
 * No-op hyphenation: every word is one unbreakable syllable.
 *
 * textkit calls `syllables(word)` for each word and expects an array of
 * string parts that concatenate back to the word. Returning [word] disables
 * hyphenation — the same behavior the renderer documents for a
 * hyphenationCallback that returns [word].
 *
 * The upstream package ships real English hyphenation patterns, but none of
 * this report's text relies on hyphenated line breaks; losing them costs
 * nothing and removes the fragile dependency entirely.
 */
function syllables(word) {
  if (word === null || word === undefined) return [];
  return [String(word)];
}

module.exports = { syllables, default: syllables };
