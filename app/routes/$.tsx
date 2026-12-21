import type {Route} from './+types/$';
import {notFound} from '~/lib/notFound';

export async function loader({request, context}: Route.LoaderArgs) {
  throw await notFound(
    context,
    `${new URL(request.url).pathname} not found`,
  );
}

export default function CatchAllPage() {
  return null;
}
