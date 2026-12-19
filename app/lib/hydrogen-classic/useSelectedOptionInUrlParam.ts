/**
 * Vendored from classic Hydrogen (packages/hydrogen-react/src/useSelectedOptionInUrlParam.tsx, @shopify/hydrogen 2026.4.9,
 * MIT License, Copyright 2023-present Shopify Inc.).
 *
 * Hydrogen 2026.10 no longer ships this helper. It is kept here unchanged
 * except for imports so the site behaves exactly as it did before the
 * migration.
 */
import {useEffect} from 'react';
import {mapSelectedProductOptionToObject} from './getProductOptions';
import type {SelectedOption} from '@shopify/hydrogen/storefront-api-types';

/** @publicDocs */
export function useSelectedOptionInUrlParam(
  selectedOptions: Pick<SelectedOption, 'name' | 'value'>[],
): null {
  useEffect(() => {
    const optionsSearchParams = new URLSearchParams(
      mapSelectedProductOptionToObject(selectedOptions || []),
    );
    const currentSearchParams = new URLSearchParams(window.location.search);

    // ts ignoring the URLSearchParams not iterable error for now
    // https://stackoverflow.com/questions/72522489/urlsearchparams-not-accepting-string#answer-72522838
    // TODO: update ts lib
    const combinedSearchParams = new URLSearchParams({
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      ...Object.fromEntries(currentSearchParams),
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      ...Object.fromEntries(optionsSearchParams),
    });

    if (combinedSearchParams.size > 0) {
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}?${combinedSearchParams.toString()}`,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(selectedOptions)]);

  return null;
}
