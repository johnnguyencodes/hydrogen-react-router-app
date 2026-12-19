import {redirect} from 'react-router';
import type {Route} from './+types/account.$';
import {requireCustomerAccount} from '~/lib/customer-account';

// fallback wild card for all unauthenticated routes in account section
export async function loader({context, request}: Route.LoaderArgs) {
  await requireCustomerAccount(context, request);

  return redirect('/account');
}
