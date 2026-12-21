import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import {PostPage} from '~/components/PostPage';
import {loadPostForSection, postMeta} from '~/lib/postRoute';

export async function loader(args: LoaderFunctionArgs) {
  return loadPostForSection(args, 'photography');
}

export const meta: MetaFunction<typeof loader> = ({data, matches}) =>
  postMeta(matches, data, '/photography/journal');

export default function Route() {
  const {post} = useLoaderData<typeof loader>();
  return <PostPage post={post} />;
}
