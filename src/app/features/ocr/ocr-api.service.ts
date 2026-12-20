import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpEventType, HttpContext } from '@angular/common/http';
import { Observable, defer } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ImagemDto, Page } from './ocr.model';
import { SKIP_GLOBAL_LOADER } from '../../core/auth/skip-global-loader.token';

@Injectable({
  providedIn: 'root',
})
export class OcrApiService {
  private readonly http = inject(HttpClient);

  private readonly baseUrl = `${environment.apiUrl}/ocr/imagens`;

  upload(arquivo: File): Observable<ImagemDto> {
    const formData = new FormData();

    formData.append('arquivo', arquivo);

    return this.http.post<ImagemDto>(this.baseUrl, formData, {
      context: new HttpContext().set(SKIP_GLOBAL_LOADER, true),
    });
  }

  detalhe(id: number): Observable<ImagemDto> {
    return this.http.get<ImagemDto>(`${this.baseUrl}/${id}`);
  }

  eventos(id: number): Observable<ImagemDto> {
    return defer(() => new Observable<ImagemDto>((observer) => {
      let cursor = 0;
      let buffer = '';
      const consumir = (texto: string) => {
        buffer += texto.slice(cursor);
        cursor = texto.length;
        // partialText is cumulative; preserve incomplete SSE frames across chunks.
        const separador = /\r?\n\r?\n/;
        let match: RegExpExecArray | null;
        while ((match = separador.exec(buffer)) !== null) {
          const frame = buffer.slice(0, match.index);
          buffer = buffer.slice(match.index + match[0].length);
          const linhas = frame.split(/\r?\n/);
          if (!linhas.some((linha) => linha.trim() === 'event:status' || linha.trim() === 'event: status')) continue;
          const data = linhas.filter((linha) => linha.startsWith('data:'))
            .map((linha) => linha.slice(5).replace(/^ /, '')).join('\n');
          if (!data) continue;
          const imagem = JSON.parse(data) as ImagemDto;
          if (imagem.id !== id || !['PENDENTE', 'PROCESSANDO', 'PROCESSADO', 'ERRO'].includes(imagem.status)) {
            throw new Error('Evento OCR inválido');
          }
          observer.next(imagem);
          if (observer.closed) return;
        }
      };
      const sub = this.http.get(`${this.baseUrl}/${id}/eventos`, {
        headers: { Accept: 'text/event-stream' },
        context: new HttpContext().set(SKIP_GLOBAL_LOADER, true),
        observe: 'events', responseType: 'text', reportProgress: true,
      }).subscribe({
        next: (evento) => {
          try {
            if (evento.type === HttpEventType.DownloadProgress && evento.partialText !== undefined) consumir(evento.partialText);
            if (evento.type === HttpEventType.Response && evento.body !== null) consumir(evento.body);
          } catch (erro) { observer.error(erro); }
        },
        error: (erro) => observer.error(erro),
        complete: () => observer.complete(),
      });
      return () => sub.unsubscribe();
    }));
  }

  listar(page = 0): Observable<Page<ImagemDto>> {
    const params = new HttpParams().set('page', page).set('size', 5);
    return this.http.get<Page<ImagemDto>>(this.baseUrl, {
      params,
      context: new HttpContext().set(SKIP_GLOBAL_LOADER, true),
    });
  }

  buscar(codigo: string, page = 0, size = 5): Observable<Page<ImagemDto>> {
    const params = new HttpParams().set('codigo', codigo).set('page', page).set('size', size);

    return this.http.get<Page<ImagemDto>>(`${this.baseUrl}/buscar`, {
      params,
      context: new HttpContext().set(SKIP_GLOBAL_LOADER, true),
    });
  }

  miniatura(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/miniatura`, {
      responseType: 'blob',
      context: new HttpContext().set(SKIP_GLOBAL_LOADER, true),
    });
  }

  arquivo(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/arquivo`, {
      responseType: 'blob',
      context: new HttpContext().set(SKIP_GLOBAL_LOADER, true),
    });
  }

  reprocessar(id: number): Observable<ImagemDto> {
    return this.http.post<ImagemDto>(`${this.baseUrl}/${id}/reprocessar`, null);
  }
}
