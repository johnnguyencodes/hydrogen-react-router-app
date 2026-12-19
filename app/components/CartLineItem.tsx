import type {CartLayout} from '~/components/CartMain';
import {Image} from '~/lib/hydrogen-classic/Image';
import {useVariantUrl} from '~/lib/variants';
import {Link} from 'react-router';
import {ProductPrice} from './ProductPrice';
import {useAside} from './Aside';
import {useCart, useCartForm, type CartLine} from '~/lib/cart';

/**
 * A single line item in the cart. It displays the product image, title, price.
 * It also provides controls to update the quantity or remove the line item.
 */
export function CartLineItem({
  layout,
  line,
}: {
  layout: CartLayout;
  line: CartLine;
}) {
  const {id, merchandise} = line;
  const product = merchandise?.product;
  const title = merchandise?.title ?? '';
  const image = merchandise?.image;
  const selectedOptions = merchandise?.selectedOptions ?? [];
  const lineItemUrl = useVariantUrl(product?.handle ?? '', selectedOptions);
  const {close} = useAside();

  return (
    <li key={id} className="cart-line">
      {image && (
        <Image
          alt={title}
          aspectRatio="1/1"
          data={image}
          height={100}
          loading="lazy"
          width={100}
        />
      )}

      <div>
        <Link
          prefetch="intent"
          to={lineItemUrl}
          onClick={() => {
            if (layout === 'aside') {
              close();
            }
          }}
        >
          <p>
            <strong>{product?.title}</strong>
          </p>
        </Link>
        <ProductPrice price={line?.cost?.totalAmount} />
        <ul>
          {selectedOptions.map((option) => (
            <li key={option.name}>
              <small>
                {option.name}: {option.value}
              </small>
            </li>
          ))}
        </ul>
        <CartLineQuantity line={line} />
      </div>
    </li>
  );
}

/**
 * Provides the controls to update the quantity of a line item in the cart.
 * These controls are disabled while a change to the line is in flight, for
 * example when the line is new and the server hasn't confirmed it yet.
 */
function CartLineQuantity({line}: {line: CartLine}) {
  const {formProps, register} = useCartForm();
  const isPending = useCart((state) => state.pending.lines.has(line.id));
  if (!line || typeof line?.quantity === 'undefined') return null;
  const {id: lineId, quantity} = line;

  return (
    <form {...formProps()} className="cart-line-quantity">
      <input type="hidden" {...register('lineId', {value: lineId})} />
      <small>Quantity: {quantity} &nbsp;&nbsp;</small>
      <button
        aria-label="Decrease quantity"
        disabled={quantity <= 1 || !!isPending}
        type="submit"
        {...register('decrease')}
      >
        <span>&#8722; </span>
      </button>
      &nbsp;
      <button
        aria-label="Increase quantity"
        disabled={!!isPending}
        type="submit"
        {...register('increase')}
      >
        <span>&#43;</span>
      </button>
      &nbsp;
      <button disabled={!!isPending} type="submit" {...register('remove')}>
        Remove
      </button>
    </form>
  );
}
