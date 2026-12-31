export interface Preferences {
  read(): { readonly helpShown: boolean; readonly actionsFolded: boolean };
  save(changed: { readonly helpShown?: boolean; readonly actionsFolded?: boolean }): void;
}
