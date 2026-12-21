import {Link} from 'react-router';

/**
 * A list with nothing to show yet: one plain line and a link back.
 * `<message> · <link label>`; no photo.
 */
export function EmptyState({
  message,
  to,
  linkLabel,
  className = '',
}: {
  message: string;
  to: string;
  linkLabel: string;
  className?: string;
}) {
  return (
    <p
      className={`empty-state my-4 max-w-[65ch] text-[var(--color-fg-text)] ${className}`}
    >
      {message} &middot;{' '}
      <Link
        to={to}
        className="text-[var(--color-fg-blue)] underline underline-offset-2"
      >
        {linkLabel}
      </Link>
    </p>
  );
}
