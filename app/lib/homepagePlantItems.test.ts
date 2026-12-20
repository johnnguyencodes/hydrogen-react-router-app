import {describe, it, expect} from 'vitest';
import {buildPlantJournalItems} from '~/lib/homepagePlantItems';

describe('buildPlantJournalItems', () => {
  it('returns an empty array for a null response', () => {
    expect(buildPlantJournalItems(null)).toEqual([]);
  });

  it('skips plants without a journal metafield', () => {
    const response = {
      collection: {
        products: {
          nodes: [
            {
              title: 'No journal plant',
              handle: 'no-journal-plant',
              updatedAt: '2024-03-01T00:00:00Z',
              images: {nodes: []},
              metafields: [{key: 'images', value: '[]'}],
            },
          ],
        },
      },
    };

    expect(buildPlantJournalItems(response)).toEqual([]);
  });

  it('builds a card item from the latest journal entry with stripped HTML and the fallback image', () => {
    const journal = JSON.stringify([
      {
        date: '2024-01-10',
        title: 'Old entry',
        content: '<p>an old entry</p>',
        journalType: 'care',
      },
      {
        date: '2024-06-15',
        title: 'New entry',
        content: '<p>a <strong>new</strong> entry</p>',
        journalType: 'care',
      },
    ]);

    const response = {
      collection: {
        products: {
          nodes: [
            {
              title: 'Monstera',
              handle: 'monstera',
              updatedAt: '2024-06-15T00:00:00Z',
              images: {
                nodes: [
                  {
                    url: 'https://cdn.example.com/monstera.jpg',
                    altText: 'Monstera leaf',
                    width: 800,
                    height: 600,
                  },
                ],
              },
              metafields: [{key: 'journal', value: journal}],
            },
          ],
        },
      },
    };

    expect(buildPlantJournalItems(response)).toEqual([
      {
        status: 'active',
        title: 'Monstera',
        description: 'a new entry',
        url: 'https://www.johnnguyen.codes/plants/monstera',
        relativeUrlPath: '/plants/monstera',
        pageType: 'plants',
        publishedAt: '2024-06-15',
        updatedAt: '2024-06-15T00:00:00Z',
        media: [
          {
            url: 'https://cdn.example.com/monstera.jpg',
            width: 800,
            height: 600,
            altText: 'Monstera leaf',
          },
        ],
      },
    ]);
  });
});
