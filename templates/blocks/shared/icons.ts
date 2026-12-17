import {
  LucideEye,
  LucideCheck,
  LucideUser,
  LucideEyeOff,
  LucideCircleX,
  provideLucideIcons,
} from '@lucide/angular';

export function provideAuthIcons() {
  return provideLucideIcons(
    LucideEye,
    LucideEyeOff,
    LucideCircleX,
    LucideUser,
    LucideCheck,
  );
}
