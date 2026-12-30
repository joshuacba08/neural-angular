import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  lucideBarChart2,
  lucideCopy,
  lucideDatabase,
  lucideEdit3,
  lucideGitBranch,
  lucideLayoutGrid,
  lucideList,
  lucideShare2,
  lucideTable,
  lucideTable2,
  lucideTerminal,
  lucideTimer,
  lucideTrash,
} from '@ng-icons/lucide';
import {
  provideNeuralIcons,
  provideNeuralOverlay,
  provideNeuralTheme,
} from '@neural/angular-ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideNeuralTheme({
      defaultTheme: 'dark',
      storage: false,
    }),
    provideNeuralIcons({
      extra: {
        'bar-chart-2': lucideBarChart2,
        copy: lucideCopy,
        database: lucideDatabase,
        'edit-3': lucideEdit3,
        'git-branch': lucideGitBranch,
        'layout-grid': lucideLayoutGrid,
        list: lucideList,
        'share-2': lucideShare2,
        table: lucideTable,
        'table-2': lucideTable2,
        terminal: lucideTerminal,
        timer: lucideTimer,
        trash: lucideTrash,
      },
    }),
    provideNeuralOverlay(),
  ],
};
