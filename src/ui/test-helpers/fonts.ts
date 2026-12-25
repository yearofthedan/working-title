import { vi } from 'vite-plus/test';

export const holdingTheFonts = (): { readonly arrive: () => void } => {
  const held = Promise.withResolvers<FontFaceSet>();
  const fonts = document.fonts;
  const ready = vi.spyOn(fonts, 'ready', 'get').mockReturnValue(held.promise);
  return {
    arrive: () => {
      ready.mockRestore();
      held.resolve(fonts);
    },
  };
};
