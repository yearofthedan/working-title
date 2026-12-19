import type { FolderHandles } from '../../ports/folder-handles';

export const aHandleStore = (): FolderHandles => {
  let kept: FileSystemHandle | undefined;
  return {
    put: async (handle) => {
      kept = handle;
    },
    get: async () => {
      const held = kept;
      return held instanceof FileSystemDirectoryHandle ? held : undefined;
    },
  };
};
