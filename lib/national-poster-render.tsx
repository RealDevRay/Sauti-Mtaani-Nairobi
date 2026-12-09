import { buildNationalAggregate } from "./national-aggregates";
import { nationalGraphicData, renderNationalGraphic } from "./national-graphic";
import { OgNationalPosterLayout, posterDimensions } from "./og-national-poster";
import { resolveLang } from "./lang-cookie";

export async function renderNationalPosterPng(searchParams: URLSearchParams): Promise<ArrayBuffer> {
  const aggregate = await buildNationalAggregate();
  const top = searchParams.get("top");
  const limit = top && /^[1-9]\d?$/.test(top) ? Number(top) : undefined;
  const graphic = await nationalGraphicData(aggregate, resolveLang(searchParams.get("lang")), limit);
  const png = await renderNationalGraphic(<OgNationalPosterLayout {...graphic} />, posterDimensions(graphic.rows.length));
  return png.buffer;
}
