export type NFileUploadMode = 'advanced' | 'basic';

export type NFileUploadItemStatus = 'pending' | 'uploading' | 'uploaded' | 'error';

export interface NFileUploadEntry {
  id: string;
  file?: File;
  name: string;
  size: number;
  type: string;
  previewUrl?: string;
  progress: number;
  status: NFileUploadItemStatus;
  errorMessage?: string;
}

export interface NFileUploadError {
  fileName: string;
  reason: 'size' | 'type' | 'maxFiles' | 'duplicate' | 'maxTotalSize';
  message: string;
}
