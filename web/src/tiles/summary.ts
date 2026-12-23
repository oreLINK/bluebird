/** Accessible one-line summary of a ranked station, shared by the tile rows. */
import { type KpiView, type RankItem, displayOf, itemLabel, itemNote, scaleMax } from '../lib/kpiView';
import { type Locale, pickLocalized } from '../lib/i18n/core';

interface Translator {
  locale: Locale;
  // Method syntax: accepts the i18n store, whose keys are a narrower union.
  t(key: string, params?: Record<string, string | number>): string;
}

/**
 * "1. Cauterets, 82 %, high reliability", "1. Porté-Puymorens, −24 °C (risque modéré), …",
 * "1. Gourette, niveau 4 sur 5, fort, …" (live) or "1. La Pierre Saint-Martin, 4,43 m".
 */
export function itemSummary(
  view: KpiView,
  item: RankItem,
  rank: number,
  station: string,
  i18n: Translator,
): string {
  const note = itemNote(item, i18n.locale);
  const label = item.step
    ? i18n.t('a11y.scale', {
        value: item.value,
        max: scaleMax(displayOf(view.kpi)),
        label: pickLocalized(item.step.label, i18n.locale).toLocaleLowerCase(i18n.locale),
      })
    : itemLabel(view, item, i18n.locale);
  const text = i18n.t('a11y.rowSummary', {
    rank,
    station,
    percent: note ? `${label} (${note})` : label,
  });
  if (!item.reliability) return text;
  return `${text}, ${i18n.t('a11y.reliability', { level: i18n.t(`reliability.${item.reliability}`) })}`;
}
