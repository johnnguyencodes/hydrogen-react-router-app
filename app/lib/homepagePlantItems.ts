import {
  getLatestJournalEntry,
  getEntryImage,
  stripHtml,
} from '~/lib/plantPageUtils';

export type HomepagePlantsWithJournalData = {
  collection?: {
    products: {
      nodes: Array<{
        title: string;
        handle: string;
        updatedAt: string;
        images: {
          nodes: Array<{
            url: string;
            altText: string | null;
            width: number | null;
            height: number | null;
          }>;
        };
        metafields: Array<{key: string; value: string | null} | null>;
      }>;
    };
  } | null;
};

/**
 * Builds PageSeoData-shaped items from plant products so they can be
 * merged with photography journal items and rendered by the same card
 * component. Only plants with at least one journal entry are included;
 * the card uses that entry's latest-dated image and stripped-text body.
 */
export function buildPlantJournalItems(
  response: HomepagePlantsWithJournalData | null,
): PageSeoData[] {
  if (!response?.collection) return [];

  const items: PageSeoData[] = [];

  for (const product of response.collection.products.nodes) {
    const metafields = product.metafields ?? [];
    const journalMetafield = metafields.find(
      (metafield) => metafield?.key === 'journal',
    );
    const imagesMetafield = metafields.find(
      (metafield) => metafield?.key === 'images',
    );

    if (!journalMetafield?.value) continue;

    let journal: JournalEntry[] = [];
    try {
      journal = JSON.parse(journalMetafield.value) as JournalEntry[];
    } catch (error) {
      console.error('Failed to parse journal metafield:', error);
      continue;
    }

    const latestEntry = getLatestJournalEntry(journal);
    if (!latestEntry) continue;

    let entryImage = null;
    if (imagesMetafield?.value) {
      try {
        const parsedImages = JSON.parse(
          imagesMetafield.value,
        ) as AdminImageWithMetadata[];
        entryImage = getEntryImage(parsedImages, latestEntry.date);
      } catch (error) {
        console.error('Failed to parse images metafield:', error);
      }
    }

    const fallbackImage = product.images.nodes[0];
    const media = entryImage?.image
      ? {
          url: entryImage.image.url,
          width: entryImage.image.width,
          height: entryImage.image.height,
          altText:
            entryImage.alt ||
            fallbackImage?.altText ||
            `${product.title} journal image`,
        }
      : {
          url: fallbackImage?.url ?? '',
          width: fallbackImage?.width ?? 0,
          height: fallbackImage?.height ?? 0,
          altText: fallbackImage?.altText || product.title,
        };

    items.push({
      status: 'active',
      title: product.title,
      description: stripHtml(latestEntry.content),
      url: `https://www.johnnguyen.codes/plants/${product.handle}`,
      relativeUrlPath: `/plants/${product.handle}`,
      pageType: 'plants',
      publishedAt: latestEntry.date,
      updatedAt: product.updatedAt,
      media: [media],
    });
  }

  return items;
}
