import {Suspense} from 'react';
import {Await} from 'react-router';
import {EmptyState} from '~/components/EmptyState';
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

          if (entries.length === 0) {
            // No product means the query failed; say nothing rather than "none".
            return data?.product ? (
              <div className="mt-10">
                <EmptyState
                  message="No journal entries yet"
                  to="/plants/collections/all-plants"
                  linkLabel="Back to all plants"
                />
              </div>
            ) : null;
          }

          return (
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
          );
        }}
      </Await>
    </Suspense>
  );
}
