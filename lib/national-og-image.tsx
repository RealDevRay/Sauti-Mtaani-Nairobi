import { buildNationalAggregate } from "./national-aggregates";
import { nationalGraphicData, renderNationalGraphic } from "./national-graphic";
import { OgNationalOpenGraphLayout, OG_SHARE_HEIGHT, OG_SHARE_LEADER_COUNT, OG_SHARE_WIDTH } from "./og-national-poster";
import type { Lang } from "./i18n";

export type NationalOgVariant = "rankings" | "ballot";

export async function createNationalPerformanceOgImage(variant: NationalOgVariant = "rankings", lang: Lang = "en") {
  const aggregate = await buildNationalAggregate();
  const graphic = await nationalGraphicData(aggregate, lang, OG_SHARE_LEADER_COUNT);
  const png = await renderNationalGraphic(
    <OgNationalOpenGraphLayout {...graphic} variant={variant} />,
    { width: OG_SHARE_WIDTH, height: OG_SHARE_HEIGHT }
  );
  return new Response(png, { headers: { "Content-Type": "image/png" } });
}
