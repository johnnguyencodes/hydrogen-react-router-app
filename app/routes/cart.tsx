import {withStorefrontRateLimit} from '@shopify/hydrogen';
import type {Route} from './+types/cart';
import {CartMain} from '~/components/CartMain';
import {cartHandlers} from '~/lib/cart-handlers';
import {storefrontClientContext} from '~/lib/storefront';

export const meta: Route.MetaFunction = () => {
  return [{title: `Hydrogen | Cart`}];
};

// Cart changes post to `/api/cart`, which the cart handlers in the root
// middleware own. This loader renders the cart on the server; the root
// CartProvider seeds from its data.
export const loader = withStorefrontRateLimit(
  async ({context, request}: Route.LoaderArgs) => {
    const storefrontClient = context.get(storefrontClientContext);
    const {data} = await cartHandlers.get({storefrontClient, request});
    return {cartData: data};
  },
);

export default function Cart() {
  return (
    <div className="cart">
      <h1>Cart</h1>
      <CartMain layout="page" />
    </div>
  );
}
