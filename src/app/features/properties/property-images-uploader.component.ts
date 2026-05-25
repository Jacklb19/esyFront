import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject
} from '@angular/core';
import { FileRecord } from '../../core/models/file.model';
import { FilesApiService } from '../../core/services/files-api.service';
import { mapApiError } from '../../shared/utils/api-error.mapper';
import { sanitizeFileName } from '../../shared/validation/input-sanitizer';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'];

@Component({
  selector: 'app-property-images-uploader',
  standalone: true,
  templateUrl: './property-images-uploader.component.html',
  styleUrl: './property-images-uploader.component.scss'
})
export class PropertyImagesUploaderComponent implements OnChanges {
  private readonly filesApi = inject(FilesApiService);

  @Input() propertyId: number | null = null;
  @Output() readonly imagesUpdated = new EventEmitter<string[]>();

  files: FileRecord[] = [];
  uploading = false;
  errorMessage = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['propertyId'] && this.propertyId) {
      this.loadExistingFiles();
    }
  }

  loadExistingFiles(): void {
    if (!this.propertyId) {
      return;
    }
    this.filesApi.getByProperty(this.propertyId).subscribe({
      next: (files) => {
        this.files = files.filter((f) => f.type === 'PROPERTY_IMAGE');
        this.emitUrls();
      },
      error: () => {
        this.files = [];
        this.emitUrls();
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.propertyId) {
      if (!this.propertyId) {
        this.errorMessage = 'Guarda la propiedad primero para subir imágenes.';
      }
      return;
    }

    const validationError = this.validateFile(file);
    if (validationError) {
      this.errorMessage = validationError;
      return;
    }

    this.uploading = true;
    this.errorMessage = '';
    this.filesApi
      .upload({
        file,
        type: 'PROPERTY_IMAGE',
        propertyId: this.propertyId
      })
      .subscribe({
        next: (record) => {
          this.files = [...this.files, record];
          this.uploading = false;
          this.emitUrls();
        },
        error: (error) => {
          this.uploading = false;
          this.errorMessage = mapApiError(error);
        }
      });
  }

  removeFile(file: FileRecord): void {
    this.files = this.files.filter((f) => f.id !== file.id);
    this.emitUrls();
  }

  private validateFile(file: globalThis.File): string | null {
    const safeName = sanitizeFileName(file.name);
    if (safeName !== file.name || safeName.includes('..')) {
      return 'Nombre de archivo no permitido.';
    }
    if (/\.(php|exe|sh|bat|cmd|js|html|svg)$/i.test(safeName)) {
      return 'Tipo de archivo no permitido.';
    }
    if (/\.(jpe?g|png|gif|webp|bmp)\.(jpe?g|png|gif|webp|bmp)$/i.test(safeName)) {
      return 'Extensión de archivo sospechosa.';
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return 'Solo se permiten imágenes (JPEG, PNG, GIF, WebP, BMP).';
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return 'El archivo no puede superar 5 MB.';
    }
    return null;
  }

  private emitUrls(): void {
    this.imagesUpdated.emit(this.files.map((f) => f.filename));
  }
}
