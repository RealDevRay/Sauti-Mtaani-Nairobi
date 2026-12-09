import { buildNationalAggregate } from "./national-aggregates";
import { nationalGraphicData, renderNationalGraphic } from "./national-graphic";
import { OgNationalPosterLayout, posterDimensions } from "./og-national-poster";
import { resolveLang } from "./lang-cookie";
import { NATIONAL_POSTER_STORY_LIMIT, nationalPosterFilename } from "./national-constants";

export async function renderNationalPosterPng(searchParams: URLSearchParams) {
  const aggregate = await buildNationalAggregate();
  const format = searchParams.get("format") === "top10" ? "top10" : "full";
  const top = searchParams.get("top");
  const limit = format === "top10" ? NATIONAL_POSTER_STORY_LIMIT : top && /^[1-9]\d?$/.test(top) ? Number(top) : undefined;
  const graphic = await nationalGraphicData(aggregate, resolveLang(searchParams.get("lang")), limit);
  const png = await renderNationalGraphic(
    <OgNationalPosterLayout {...graphic} format={format} />,
    posterDimensions(graphic.rows.length, format)
  );
  return { bytes: png.buffer, filename: nationalPosterFilename(format) };
}
