import {pageMeta} from '~/lib/seo';
import {gql, type StorefrontApi} from '@shopify/hydrogen';
import {useLoaderData, Link} from 'react-router';
import type {Route} from './+types/policies._index';
import {CacheDefault} from '~/lib/shop';
import {classicResult, storefrontClientContext} from '~/lib/storefront';
import {notFound} from '~/lib/notFound';

type PoliciesQuery = StorefrontApi.ResultOf<typeof POLICIES_QUERY>;
type PolicyItemFragment = NonNullable<
  NonNullable<PoliciesQuery['shop']>['privacyPolicy']
>;

export const meta: Route.MetaFunction = () => {
  return pageMeta({
    title: 'Policies',
    description: 'The policies for John Nguyen Codes.',
  });
};

export async function loader({context}: Route.LoaderArgs) {
  const data: PoliciesQuery = await context
    .get(storefrontClientContext)
    .graphql(POLICIES_QUERY, {cache: CacheDefault()})
    .then(classicResult);

  const shopPolicies = data.shop;
  const policies: PolicyItemFragment[] = [
    shopPolicies?.privacyPolicy,
    shopPolicies?.shippingPolicy,
    shopPolicies?.termsOfService,
    shopPolicies?.refundPolicy,
    shopPolicies?.subscriptionPolicy,
  ].filter((policy): policy is PolicyItemFragment => policy != null);

  if (!policies.length) {
    throw await notFound(context, 'No policies found');
  }

  return {policies};
}

export default function Policies() {
  const {policies} = useLoaderData<typeof loader>();

  return (
    <div className="policies">
      <h1>Policies</h1>
      <div>
        {policies.map((policy) => (
          <fieldset key={policy.id}>
            <Link to={`/policies/${policy.handle}`}>{policy.title}</Link>
          </fieldset>
        ))}
      </div>
    </div>
  );
}

const POLICIES_QUERY = gql(`
  fragment PolicyItem on ShopPolicy {
    id
    title
    handle
  }
  query Policies ($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    shop {
      privacyPolicy {
        ...PolicyItem
      }
      shippingPolicy {
        ...PolicyItem
      }
      termsOfService {
        ...PolicyItem
      }
      refundPolicy {
        ...PolicyItem
      }
      subscriptionPolicy {
        id
        title
        handle
      }
    }
  }
`);
