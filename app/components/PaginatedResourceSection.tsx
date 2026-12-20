import * as React from 'react';
import {useNavigation} from 'react-router';
import {Pagination} from '~/lib/hydrogen-classic/Pagination';
import {buttonVariants} from '~/components/ui/button';
import {cn} from '~/lib/utils';
import {useLoadMoreOnScroll} from '~/lib/useLoadMoreOnScroll';

/**
 * <PaginatedResourceSection > is a component that encapsulate how the previous and next behaviors throughout your application.
 */
export function PaginatedResourceSection<NodesType>({
  connection,
  children,
  resourcesClassName,
  autoLoad = false,
}: {
  connection: React.ComponentProps<typeof Pagination<NodesType>>['connection'];
  children: (props: {node: NodesType; index: number}) => React.ReactNode;
  resourcesClassName?: string;
  autoLoad?: boolean;
}) {
  const navigation = useNavigation();
  const loadMoreRef = useLoadMoreOnScroll(
    autoLoad && navigation.state === 'idle',
    connection.pageInfo.endCursor,
  );

  return (
    <Pagination connection={connection}>
      {({nodes, isLoading, PreviousLink, NextLink}) => {
        const resourcesMarkup = nodes.map((node, index) =>
          children({node, index}),
        );

        return (
          <div>
            <div className="flex justify-center mb-5">
              <PreviousLink className={cn(buttonVariants({variant: 'pill'}))}>
                {isLoading ? 'Loading...' : '↑ Load previous'}
              </PreviousLink>
            </div>
            {resourcesClassName ? (
              <div className={resourcesClassName}>{resourcesMarkup}</div>
            ) : (
              resourcesMarkup
            )}
            <div ref={loadMoreRef} className="flex justify-center mt-5 mb-4">
              <NextLink className={cn(buttonVariants({variant: 'pill'}))}>
                {isLoading ? 'Loading...' : 'Load more ↓'}
              </NextLink>
            </div>
          </div>
        );
      }}
    </Pagination>
  );
}
