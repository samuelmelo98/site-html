import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ImagemDto, Page } from './ocr.model';

@Injectable({
  providedIn: 'root',
})
export class OcrApiService {
  private readonly http = inject(HttpClient);

  private readonly baseUrl = `${environment.apiUrl}/ocr/imagens`;

  upload(arquivo: File): Observable<ImagemDto> {
    const formData = new FormData();

    formData.append('arquivo', arquivo);

    return this.http.post<ImagemDto>(this.baseUrl, formData);
  }

  detalhe(id: number): Observable<ImagemDto> {
    return this.http.get<ImagemDto>(`${this.baseUrl}/${id}`);
  }

  buscar(codigo: string, page = 0, size = 12): Observable<Page<ImagemDto>> {
    const params = new HttpParams().set('codigo', codigo).set('page', page).set('size', size);

    return this.http.get<Page<ImagemDto>>(`${this.baseUrl}/buscar`, { params });
  }

  arquivo(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/arquivo`, {
      responseType: 'blob',
    });
  }

  reprocessar(id: number): Observable<ImagemDto> {
    return this.http.post<ImagemDto>(`${this.baseUrl}/${id}/reprocessar`, null);
  }
}
