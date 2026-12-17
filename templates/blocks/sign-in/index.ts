import { type ProviderToken, makeEnvironmentProviders } from '@angular/core';
import { provideAuthIcons } from '../shared/icons';
import { ACCESS_GATEWAY, type AccessGateway } from './sign-in.facade';

export { SignIn } from './sign-in';
export { ActivityPanel } from './feature';
export {
  SignInFacade,
  ACCESS_GATEWAY,
  type AccessGateway,
  type Credentials,
} from './sign-in.facade';

export function provideSignIn(adapter: ProviderToken<AccessGateway>) {
  return makeEnvironmentProviders([
    provideAuthIcons(),
    { provide: ACCESS_GATEWAY, useExisting: adapter },
  ]);
}
