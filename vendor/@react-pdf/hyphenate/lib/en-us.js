/**
 * The en-us dictionary entry textkit imports
 * (`import { syllables } from '@react-pdf/hyphenate/en-us'`).
 * Identical contract to the root index: [word] means no hyphenation points.
 */
const { syllables } = require("./index.js");

module.exports = { syllables, default: syllables };
