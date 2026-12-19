export interface FolderHandles {
  put(handle: FileSystemHandle): Promise<void>;
  get(): Promise<FileSystemDirectoryHandle | undefined>;
}
