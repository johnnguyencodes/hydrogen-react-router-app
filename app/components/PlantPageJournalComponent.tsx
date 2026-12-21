import {Suspense} from 'react';
import {Await} from 'react-router';
import {JournalEntry} from './JournalEntry';
import {toPlantJournalEntries} from '~/lib/plantPhotos';

export function PlantPageJournalComponent({
  journalPromise,
  productTitle,
}: PlantPageJournalComponentProps) {
  return (
    <Suspense fallback={null}>
      <Await resolve={journalPromise}>
        {(data) => {
          const entries = toPlantJournalEntries(
            data?.product?.journalEntries?.references?.nodes,
          );

          // Plant pages hide sections with no data
          return entries.length > 0 ? (
            <div className="mt-10">
              <div className="journal-entries">
                {entries.map((entry, index) => (
                  <JournalEntry
                    entry={entry}
                    key={entry.id}
                    productTitle={productTitle}
                    backgroundColor={index % 2 === 0 ? 4 : 0}
                    priority={index === 0}
                  />
                ))}
              </div>
            </div>
          ) : null;
        }}
      </Await>
    </Suspense>
  );
}
