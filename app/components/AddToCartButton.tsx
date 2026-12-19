import {useCart, useCartForm} from '~/lib/cart';

export type AddToCartLine = {merchandiseId: string; quantity: number};

export function AddToCartButton({
  children,
  disabled,
  lines,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  lines: Array<AddToCartLine>;
  onClick?: () => void;
}) {
  const {formProps, register} = useCartForm();
  const isPending = useCart((state) => state.pending.lines.size > 0);
  const line = lines[0];

  return (
    <form {...formProps()}>
      {line ? (
        <>
          <input
            type="hidden"
            {...register('merchandiseId', {value: line.merchandiseId})}
          />
          <input
            type="hidden"
            {...register('quantity', {value: line.quantity})}
          />
        </>
      ) : null}
      <button
        type="submit"
        onClick={onClick}
        disabled={disabled ?? !!isPending}
        {...register('add')}
      >
        {children}
      </button>
    </form>
  );
}
