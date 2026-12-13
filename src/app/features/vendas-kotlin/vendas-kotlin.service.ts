import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

import { CriarVendaRequest, VendaResponse, PaginaVenda } from './vendas-kotlin.model';

@Injectable({
  providedIn: 'root',
})
export class VendasKotlinService {
  private readonly http = inject(HttpClient);

  private readonly url = `${environment.apiUrl}/vendas/kotlin`;

  criar(request: CriarVendaRequest) {
    return this.http.post<VendaResponse>(this.url, request);
  }

  buscar(id: number) {
    return this.http.get<VendaResponse>(`${this.url}/${id}`);
  }

  listar(page = 0, size = 10) {
    return this.http.get<PaginaVenda>(this.url, {
      params: {
        page,
        size,
        sort: 'id,desc',
      },
    });
  }
}
