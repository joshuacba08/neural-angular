export type NFileUploadMode = 'advanced' | 'basic';

export type NFileUploadItemStatus = 'pending' | 'uploading' | 'uploaded' | 'error';

export interface NFileUploadEntry {
  id: string;
  file?: File;
  name: string;
  size: number;
  type: string;
  previewUrl?: string;
  /** From 0 to 100. Set it while you send the file. */
  progress: number;
  /** Set it to `uploaded` or `error` when your server answers. */
  status: NFileUploadItemStatus;
  errorMessage?: string;
}

export interface NFileUploadError {
  fileName: string;
  reason: 'size' | 'type' | 'maxFiles' | 'duplicate' | 'maxTotalSize';
  message: string;
}
