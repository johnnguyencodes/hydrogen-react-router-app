import type {CartLayout} from '~/components/CartMain';
import {Money} from '~/components/Money';
import {useCartForm, type CartData} from '~/lib/cart';

type CartSummaryProps = {
  cart: CartData | undefined;
  layout: CartLayout;
};

export function CartSummary({cart, layout}: CartSummaryProps) {
  const className =
    layout === 'page' ? 'cart-summary-page' : 'cart-summary-aside';

  return (
    <div aria-labelledby="cart-summary" className={className}>
      <h4>Totals</h4>
      <dl className="cart-subtotal">
        <dt>Subtotal</dt>
        <dd>
          {cart?.cost?.subtotalAmount?.amount ? (
            <Money data={cart?.cost?.subtotalAmount} />
          ) : (
            '-'
          )}
        </dd>
      </dl>
      <CartDiscounts discountCodes={cart?.discountCodes} />
      <CartCheckoutActions checkoutUrl={cart?.checkoutUrl} />
    </div>
  );
}

function CartCheckoutActions({checkoutUrl}: {checkoutUrl?: string | null}) {
  if (!checkoutUrl) return null;

  return (
    <div>
      <a href={checkoutUrl} target="_self">
        <p>Continue to Checkout &rarr;</p>
      </a>
      <br />
    </div>
  );
}

function CartDiscounts({
  discountCodes,
}: {
  discountCodes?: CartData['discountCodes'];
}) {
  const {formProps, register} = useCartForm();
  const codes: string[] =
    discountCodes
      ?.filter((discount) => discount.applicable)
      ?.map(({code}) => code) || [];

  return (
    <div>
      {/* Have existing discount, display it with a remove option */}
      <dl hidden={!codes.length}>
        <div>
          <dt>Discount(s)</dt>
          {codes.map((code) => (
            <form key={code} {...formProps()}>
              <div className="cart-discount">
                <input
                  type="hidden"
                  {...register('discountCode', {value: code})}
                />
                <code>{code}</code>
                &nbsp;
                <button type="submit" {...register('discount-remove')}>
                  Remove
                </button>
              </div>
            </form>
          ))}
        </div>
      </dl>

      {/* Show an input to apply a discount */}
      <form {...formProps()}>
        <div>
          <input
            type="text"
            placeholder="Discount code"
            {...register('discountCode', {defaultValue: ''})}
          />
          &nbsp;
          <button type="submit" {...register('discount-apply')}>
            Apply
          </button>
        </div>
      </form>
    </div>
  );
}
