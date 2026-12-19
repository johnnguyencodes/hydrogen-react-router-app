import {Suspense} from 'react';
import {Await} from 'react-router';
import {JournalEntry} from './JournalEntry';
import {parseJournal} from '~/lib/plantPageUtils';

export function PlantPageJournalComponent({
  journalPromise,
  parsedImageData,
  productTitle,
  latestCarouselDateString,
}: PlantPageJournalComponentProps) {
  return (
    <Suspense fallback={null}>
      <Await resolve={journalPromise}>
        {/* data is the resolved value of journalPromise */}
        {(data) => {
          // Await gives us the result of journalPromise when it's done
          const journalMetafield = data?.product?.journal;

          const journal = parseJournal(journalMetafield?.value);

          // Render parsed journal entries, or nothing when there are none
          return journal.length > 0 ? (
            <div className="mt-10">
              <div className="journal-entries">
                {journal.map((entry, index) => (
                  <JournalEntry
                    entry={entry}
                    key={entry.date}
                    parsedImageData={parsedImageData}
                    productTitle={productTitle}
                    latestCarouselDateString={latestCarouselDateString}
                    backgroundColor={index % 2 === 0 ? 4 : 0}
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
