import { type ProviderToken, makeEnvironmentProviders } from '@angular/core';
import { provideAuthIcons } from '../shared/icons';
import {
  REGISTRATION_GATEWAY,
  type RegistrationGateway,
} from './registration.store';

export { SignUp } from './sign-up';
export { StoriesPanel } from './feature';
export {
  RegistrationStore,
  REGISTRATION_GATEWAY,
  type RegistrationGateway,
  type Registration,
} from './registration.store';

export function provideSignUp(adapter: ProviderToken<RegistrationGateway>) {
  return makeEnvironmentProviders([
    provideAuthIcons(),
    { provide: REGISTRATION_GATEWAY, useExisting: adapter },
  ]);
}
