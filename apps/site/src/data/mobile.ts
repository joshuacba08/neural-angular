export interface MobileNavItem {
  label: string;
  href: string;
  icon: string;
  description: string;
  keywords: string;
  badge?: string;
  badgeTone?: 'new' | 'updated';
}

export interface MobileNavGroup {
  title: string;
  items: MobileNavItem[];
}

export const mobileNavGroups: MobileNavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Neural Mobile',
        href: '/mobile',
        icon: 'smartphone',
        description:
          'Build mobile web and Android apps with Angular and the Neural Angular UI package.',
        keywords: 'mobile app phone android ios webview capacitor native touch pwa',
        badge: 'New',
        badgeTone: 'new',
      },
      {
        label: 'Starter App',
        href: '/mobile/starter',
        icon: 'layout-template',
        description:
          'Start from an app with tabs, a list, a form, and Capacitor already set up.',
        keywords:
          'mobile starter template new project tabs list detail form capacitor android giget create app',
      },
    ],
  },
  {
    title: 'Learn',
    items: [
      {
        label: 'Quick Start',
        href: '/mobile/get-started',
        icon: 'rocket',
        description:
          'Set the viewport, import the styles, and build a first screen with a top bar and bottom navigation.',
        keywords: 'mobile quick start install viewport-fit cover first screen layout 100dvh',
      },
      {
        label: 'Screen Components',
        href: '/mobile/screens',
        icon: 'panel-bottom',
        description:
          'Use NAppBar, NBottomNav, and NBottomSheet, and choose the right overlay for a phone.',
        keywords:
          'mobile screens app bar bottom nav bottom sheet n-app-bar n-bottom-nav n-bottom-sheet drawer drag service',
      },
      {
        label: 'Safe Areas & Touch',
        href: '/mobile/safe-areas-touch',
        icon: 'hand',
        description:
          'Keep content clear of notches and system bars, and raise small controls to 44 pixels.',
        keywords:
          'mobile safe area notch inset --n-safe-top --n-safe-bottom touch density n-density-touch --n-touch-target 44px',
      },
    ],
  },
  {
    title: 'Native App',
    items: [
      {
        label: 'Android with Capacitor',
        href: '/mobile/capacitor',
        icon: 'package',
        description:
          'Package the app for Android, and connect the back button, system bars, keyboard, and haptics.',
        keywords:
          'mobile capacitor android apk webview angular-mobile provideNeuralMobile NeuralMobileService onBack haptic back button system bars keyboard haptics emulator cap sync run ios',
      },
      {
        label: 'Release on Android',
        href: '/mobile/release',
        icon: 'upload',
        description:
          'Set the icon and version, sign the app, and build the file for Google Play.',
        keywords:
          'mobile release publish android google play store aab apk sign keystore versionCode icon app id',
      },
    ],
  },
];

export const mobileFlatItems: MobileNavItem[] = mobileNavGroups.flatMap(
  (group) => group.items,
);
