export interface Preferences {
  read(): { readonly helpShown: boolean; readonly footerFolded: boolean };
  save(changed: { readonly helpShown?: boolean; readonly footerFolded?: boolean }): void;
}
