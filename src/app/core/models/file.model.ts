export type AttachmentType = 'PROPERTY_IMAGE' | 'CONTRACT_PDF' | 'MAINTENANCE_EVIDENCE';

export interface FileRecord {
  id: number;
  filename: string;
  url: string;
  type: AttachmentType;
  contentType?: string;
  sizeBytes: number;
  uploadedAt: string;
}
