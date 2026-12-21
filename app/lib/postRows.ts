// Layout helpers for the post `rows` block. Each entry in `rows` is one row
// John grouped by hand. On tablet and desktop (sm and up) a group is exactly
// one equal-height row; on phones it is split into `phoneRows`.

export type RowsBlockRow = {photos: string[]; mobile?: number[]};

type Sized = {image: {width: number; height: number}};

export type RowsGroup<T extends Sized> = {
  /** Every resolved photo of the group, in order (the sm-and-up row). */
  photos: T[];
  /** The same photos split into phone rows. */
  phoneRows: T[][];
};

export function aspectRatio(photo: Sized): number {
  const {width, height} = photo.image;
  return width > 0 && height > 0 ? width / height : 1;
}

/**
 * Phone rows for a group with no (valid) `mobile`: a landscape photo gets a row
 * to itself; portrait and square photos pair up two per row, in order. A
 * portrait left over (odd count, or next to a landscape) goes alone.
 */
export function fallbackPhoneRows<T extends Sized>(photos: T[]): T[][] {
  const rows: T[][] = [];
  let pending: T[] = [];
  for (const photo of photos) {
    if (aspectRatio(photo) > 1) {
      if (pending.length) rows.push(pending);
      pending = [];
      rows.push([photo]);
    } else {
      pending.push(photo);
      if (pending.length === 2) {
        rows.push(pending);
        pending = [];
      }
    }
  }
  if (pending.length) rows.push(pending);
  return rows;
}

/** `mobile` is usable when it is a list of positive integers summing to `count`. */
export function parseMobile(mobile: unknown, count: number): number[] | null {
  if (!Array.isArray(mobile) || mobile.length === 0) return null;
  let total = 0;
  for (const size of mobile as unknown[]) {
    if (typeof size !== 'number' || !Number.isInteger(size) || size < 1)
      return null;
    total += size;
  }
  return total === count ? (mobile as number[]) : null;
}

/**
 * Turns the block's raw `rows` into renderable groups. Unknown handles are
 * skipped (a `mobile` split is applied to the authored list first, so a missing
 * photo does not shift the others); groups and rows left empty are dropped.
 */
export function buildRowsGroups<T extends Sized>(
  rows: unknown,
  find: (handle: string) => T | undefined,
): RowsGroup<T>[] {
  if (!Array.isArray(rows)) return [];
  const groups: RowsGroup<T>[] = [];
  for (const row of rows as ({photos?: unknown; mobile?: unknown} | null)[]) {
    if (!row) continue;
    const handles: unknown[] = Array.isArray(row?.photos) ? row.photos : [];
    const resolved = handles.map((handle) =>
      typeof handle === 'string' ? find(handle) : undefined,
    );
    const photos = resolved.filter((photo): photo is T => Boolean(photo));
    if (!photos.length) continue;

    const mobile = parseMobile(row.mobile, handles.length);
    let phoneRows: T[][];
    if (mobile) {
      phoneRows = [];
      let start = 0;
      for (const size of mobile) {
        const part = resolved
          .slice(start, start + size)
          .filter((photo): photo is T => Boolean(photo));
        if (part.length) phoneRows.push(part);
        start += size;
      }
    } else {
      phoneRows = fallbackPhoneRows(photos);
    }
    groups.push({photos, phoneRows});
  }
  return groups;
}

/**
 * Widest a row of these photos may be so none is shown above its natural
 * size: height = (width - gaps) / sum(ratio) must stay <= the smallest natural
 * height.
 */
export function rowMaxWidth(photos: Sized[], gapPx: number): number {
  const sum = photos.reduce((total, photo) => total + aspectRatio(photo), 0);
  const minHeight = Math.min(...photos.map((photo) => photo.image.height));
  return Math.floor(minHeight * sum + (photos.length - 1) * gapPx);
}
