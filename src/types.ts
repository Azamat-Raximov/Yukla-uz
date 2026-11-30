import type { YuklaUzAPI } from '../electron/shared/types';

export * from '../electron/shared/types';

declare global {
  interface Window {
    yuklaUz: YuklaUzAPI;
  }
}
