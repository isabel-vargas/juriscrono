import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CardComponent, FullscreenFrameComponent } from '../../../../shared';

@Component({
  selector: 'jc-lesson-resources',
  standalone: true,
  imports: [CardComponent, FullscreenFrameComponent],
  templateUrl: './lesson-resources.component.html',
  styleUrl: './lesson-resources.component.css'
})
export class LessonResourcesComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly videoTitle = input('Videoaula');
  readonly videoUrl = input('');
  readonly slidesTitle = input('Slides / PDF');
  readonly slidesUrl = input('');

  protected readonly pdfLoading = signal(false);
  protected readonly pdfError = signal('');
  protected readonly useGoogleViewer = signal(false);
  private readonly pdfBlobUrl = signal<string | null>(null);

  protected readonly embedVideoUrl = computed<SafeResourceUrl | null>(() => {
    const raw = (this.videoUrl() || '').trim();
    if (!raw) return null;

    const ytMatch = raw.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (ytMatch) {
      return this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube.com/embed/${ytMatch[1]}`);
    }

    const vimeoMatch = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
      return this.sanitizer.bypassSecurityTrustResourceUrl(`https://player.vimeo.com/video/${vimeoMatch[1]}`);
    }

    return null;
  });

  protected readonly normalizedSlidesUrl = computed<string>(() => {
    const raw = (this.slidesUrl() || '').trim();
    if (!raw || !this.isSafeUrl(raw)) return '';
    return this.toGitHubRawUrl(raw);
  });

  protected readonly isBlockedGitHubPage = computed<boolean>(() => {
    const raw = (this.slidesUrl() || '').trim();
    if (!raw) return false;
    const normalized = this.toGitHubRawUrl(raw);
    return /^https?:\/\/(www\.)?github\.com\//i.test(normalized);
  });

  protected readonly isGitHubRawPdf = computed<boolean>(() => {
    const url = this.normalizedSlidesUrl();
    return /^https?:\/\/raw\.githubusercontent\.com\//i.test(url) && /\.pdf(?:[?#]|$)/i.test(url);
  });

  protected readonly embedSlidesUrl = computed<SafeResourceUrl | null>(() => {
    const raw = this.normalizedSlidesUrl();
    if (!raw || this.isBlockedGitHubPage()) return null;

    if (this.isGitHubRawPdf()) {
      if (this.useGoogleViewer()) {
        return this.sanitizer.bypassSecurityTrustResourceUrl(
          `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(raw)}`
        );
      }
      const blobUrl = this.pdfBlobUrl();
      return blobUrl ? this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl) : null;
    }

    const embedUrl = this.toEmbeddableDocumentUrl(raw);
    return this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
  });

  constructor() {
    effect((onCleanup) => {
      const url = this.normalizedSlidesUrl();
      const shouldFetchAsBlob = this.isGitHubRawPdf() && !this.useGoogleViewer();

      this.pdfError.set('');

      if (!shouldFetchAsBlob || !url) {
        this.pdfLoading.set(false);
        this.pdfBlobUrl.set(null);
        return;
      }

      const controller = new AbortController();
      let createdObjectUrl: string | null = null;
      this.pdfLoading.set(true);
      this.pdfBlobUrl.set(null);

      fetch(url, { signal: controller.signal })
        .then(async (res) => {
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const buffer = await res.arrayBuffer();
          if (controller.signal.aborted) return;
          const blob = new Blob([buffer], { type: 'application/pdf' });
          createdObjectUrl = URL.createObjectURL(blob);
          this.pdfBlobUrl.set(createdObjectUrl);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const msg = err instanceof Error ? err.message : String(err);
          console.error('[LessonResources] Falha ao carregar PDF do GitHub:', msg);
          this.pdfError.set(`Não foi possível carregar o PDF diretamente (${msg}).`);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            this.pdfLoading.set(false);
          }
        });

      onCleanup(() => {
        controller.abort();
        if (createdObjectUrl) {
          URL.revokeObjectURL(createdObjectUrl);
        }
      });
    });

    effect(() => {
      // Ao trocar de aula/URL, volta para o carregamento nativo via Blob
      this.slidesUrl();
      this.useGoogleViewer.set(false);
    });
  }

  protected openWithGoogleViewer(): void {
    this.pdfError.set('');
    this.useGoogleViewer.set(true);
  }

  private isSafeUrl(url: string): boolean {
    if (url.startsWith('/') && !url.startsWith('//')) return true;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  private toGitHubRawUrl(url: string): string {
    const ghMatch = url.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/i);
    if (!ghMatch) return url;
    const [, owner, repo, rest] = ghMatch;
    const cleanRest = rest.split('#')[0].split('?')[0];
    return `https://raw.githubusercontent.com/${owner}/${repo}/${cleanRest}`;
  }

  private toEmbeddableDocumentUrl(url: string): string {
    // Office (PowerPoint / Word) no raw.githubusercontent.com
    if (/^https?:\/\/raw\.githubusercontent\.com\//i.test(url) && /\.(pptx?|ppsx?|docx?)(?:[?#]|$)/i.test(url)) {
      return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
    }

    // Google Drive file links -> /preview
    const driveFile = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
    if (driveFile) {
      return `https://drive.google.com/file/d/${driveFile[1]}/preview`;
    }

    const driveOpen = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([A-Za-z0-9_-]+)/i);
    if (driveOpen) {
      return `https://drive.google.com/file/d/${driveOpen[1]}/preview`;
    }

    // Google Slides -> /embed
    const googleSlides = url.match(/docs\.google\.com\/presentation\/d\/([A-Za-z0-9_-]+)/i);
    if (googleSlides) {
      return `https://docs.google.com/presentation/d/${googleSlides[1]}/embed?start=false&loop=false&delayms=3000`;
    }

    // Google Docs -> /preview
    const googleDocs = url.match(/docs\.google\.com\/document\/d\/([A-Za-z0-9_-]+)/i);
    if (googleDocs) {
      return `https://docs.google.com/document/d/${googleDocs[1]}/preview`;
    }

    // Dropbox -> raw=1 para visualização direta
    if (/dropbox\.com/i.test(url)) {
      if (/[?&]dl=[01]/.test(url)) {
        return url.replace(/([?&])dl=[01]/, '$1raw=1');
      }
      if (!/[?&]raw=1/.test(url)) {
        return `${url}${url.includes('?') ? '&' : '?'}raw=1`;
      }
    }

    return url;
  }
}
