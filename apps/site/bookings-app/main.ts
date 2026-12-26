import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { followSiteTheme } from './embed';

followSiteTheme();

// #region bootstrap
bootstrapApplication(App, appConfig).catch(console.error);
// #endregion
