import {formatMoney} from '@shopify/hydrogen';

type MoneyData = {amount?: string | null; currencyCode?: string | null};

/**
 * Replaces classic Hydrogen's `<Money>` component, which 2026.10 no longer
 * ships. Formats with the library's `formatMoney()` in the storefront's
 * single `en-US` locale and renders the same `<div>` wrapper. Accepts any
 * `{amount, currencyCode}` shape (Storefront or Customer Account API) and
 * renders nothing when either field is missing.
 */
export function Money({data}: {data?: MoneyData | null}) {
  if (!data?.amount || !data.currencyCode) return null;

  return (
    <div>
      {formatMoney(
        {amount: data.amount, currencyCode: data.currencyCode},
        {locale: 'en-US'},
      ).toString()}
    </div>
  );
}
