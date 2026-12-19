import {gql} from '@shopify/hydrogen/customer-account';
import type {ResultOf} from 'gql.tada';
// NOTE: https://shopify.dev/docs/api/customer/latest/objects/Customer
export const CUSTOMER_FRAGMENT = gql(`
  fragment Customer on Customer {
    id
    firstName
    lastName
    defaultAddress {
      ...Address
    }
    addresses(first: 6) {
      nodes {
        ...Address
      }
    }
  }
  fragment Address on CustomerAddress {
    id
    formatted
    firstName
    lastName
    company
    address1
    address2
    countryCode
    zoneCode
    city
    zip
    phoneNumber
  }
`);

// NOTE: https://shopify.dev/docs/api/customer/latest/queries/customer
export const CUSTOMER_DETAILS_QUERY = gql(
  `
  query CustomerDetails($language: LanguageCode) @inContext(language: $language) {
    customer {
      ...Customer
    }
  }
`,
  [CUSTOMER_FRAGMENT],
);

export type CustomerFragment = ResultOf<
  typeof CUSTOMER_DETAILS_QUERY
>['customer'];
export type AddressFragment = CustomerFragment['addresses']['nodes'][number];
