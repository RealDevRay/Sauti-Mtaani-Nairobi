/**
 * Preload and static reference for pdfkit standard fonts.
 *
 * Ensures that bundlers and @vercel/nft (Node File Trace) copy
 * pdfkit standard fonts and glyph chunks into the serverless bundle,
 * avoiding "Cannot find module Helvetica.cjs" runtime crashes.
 */
import "pdfkit/standard-fonts/Helvetica";
import "pdfkit/standard-fonts/HelveticaBold";
import "pdfkit/standard-fonts/HelveticaOblique";
import "pdfkit/standard-fonts/HelveticaBoldOblique";
import "pdfkit/standard-fonts/TimesRoman";
import "pdfkit/standard-fonts/TimesBold";
import "pdfkit/standard-fonts/TimesItalic";
import "pdfkit/standard-fonts/TimesBoldItalic";
import "pdfkit/standard-fonts/Courier";
import "pdfkit/standard-fonts/CourierBold";
import "pdfkit/standard-fonts/CourierOblique";
import "pdfkit/standard-fonts/CourierBoldOblique";
import "pdfkit/standard-fonts/Symbol";
import "pdfkit/standard-fonts/ZapfDingbats";
