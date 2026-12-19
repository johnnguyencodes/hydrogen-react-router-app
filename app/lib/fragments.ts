import {gql, type StorefrontApi} from '@shopify/hydrogen';

const MENU_ITEM_FRAGMENT = gql(`
  fragment MenuItem on MenuItem {
    id
    resourceId
    tags
    title
    type
    url
  }
`);

const CHILD_MENU_ITEM_FRAGMENT = gql(
  `
  fragment ChildMenuItem on MenuItem {
    ...MenuItem
  }
`,
  [MENU_ITEM_FRAGMENT],
);

const PARENT_MENU_ITEM_FRAGMENT = gql(
  `
  fragment ParentMenuItem on MenuItem {
    ...MenuItem
    items {
      ...ChildMenuItem
    }
  }
`,
  [MENU_ITEM_FRAGMENT, CHILD_MENU_ITEM_FRAGMENT],
);

const MENU_FRAGMENT = gql(
  `
  fragment Menu on Menu {
    id
    items {
      ...ParentMenuItem
    }
  }
`,
  [PARENT_MENU_ITEM_FRAGMENT],
);

export const HEADER_QUERY = gql(
  `
  fragment Shop on Shop {
    id
    name
    description
    primaryDomain {
      url
    }
    brand {
      logo {
        image {
          url
        }
      }
    }
  }
  query Header(
    $country: CountryCode
    $headerMenuHandle: String!
    $language: LanguageCode
  ) @inContext(language: $language, country: $country) {
    shop {
      ...Shop
    }
    menu(handle: $headerMenuHandle) {
      ...Menu
    }
  }
`,
  [MENU_FRAGMENT],
);

export const FOOTER_QUERY = gql(
  `
  query Footer(
    $country: CountryCode
    $footerMenuHandle: String!
    $language: LanguageCode
  ) @inContext(language: $language, country: $country) {
    menu(handle: $footerMenuHandle) {
      ...Menu
    }
  }
`,
  [MENU_FRAGMENT],
);

export type HeaderQuery = StorefrontApi.ResultOf<typeof HEADER_QUERY>;
export type FooterQuery = StorefrontApi.ResultOf<typeof FOOTER_QUERY>;
