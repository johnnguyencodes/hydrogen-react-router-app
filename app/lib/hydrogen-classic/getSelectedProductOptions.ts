/**
 * Vendored from classic Hydrogen (packages/hydrogen/src/product/VariantSelector.ts,
 * @shopify/hydrogen 2026.4.9, MIT License, Copyright 2023-present Shopify Inc.).
 *
 * Hydrogen 2026.10's `getSelectedProductOptions` takes `{searchParams}` and
 * can filter option names. This keeps the classic behavior: every search
 * param becomes a selected option.
 */
import type {SelectedOptionInput} from '@shopify/hydrogen/storefront-api-types';

export function getSelectedProductOptions(
  request: Request,
): SelectedOptionInput[] {
  if (typeof request?.url === 'undefined')
    throw new TypeError(`Expected a Request instance, got ${typeof request}`);

  const searchParams = new URL(request.url).searchParams;

  const selectedOptions: SelectedOptionInput[] = [];

  searchParams.forEach((value, name) => {
    selectedOptions.push({name, value});
  });

  return selectedOptions;
}
