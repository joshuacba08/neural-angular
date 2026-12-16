import { mergeApplicationConfig } from '@angular/core';
import {
  bootstrapApplication,
  type BootstrapContext,
} from '@angular/platform-browser';
import { provideServerRendering } from '@angular/platform-server';

import { config, Consumer } from './app';

const serverConfig = mergeApplicationConfig(config, {
  providers: [provideServerRendering()],
});

export default (context: BootstrapContext) =>
  bootstrapApplication(Consumer, serverConfig, context);
