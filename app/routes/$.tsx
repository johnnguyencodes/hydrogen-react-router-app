import {NOT_FOUND_TITLE, pageMeta} from '~/lib/seo';
import type {Route} from './+types/$';

export const meta: Route.MetaFunction = () => {
  return pageMeta({title: NOT_FOUND_TITLE});
};

export async function loader({request}: Route.LoaderArgs) {
  throw new Response(`${new URL(request.url).pathname} not found`, {
    status: 404,
  });
}

export default function CatchAllPage() {
  return null;
}
