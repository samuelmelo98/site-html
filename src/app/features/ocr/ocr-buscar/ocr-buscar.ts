import { Component, inject, signal, OnDestroy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';

import { Subscription, from, mergeMap, map, catchError, of, finalize } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule } from 'primeng/paginator';
import { TagModule } from 'primeng/tag';

import { OcrApiService } from '../ocr-api.service';
import { ImagemDto } from '../ocr.model';

interface ImagemResultado extends ImagemDto {
  url: string | null;
  falhaImagem: boolean;
}

@Component({
  selector: 'app-ocr-buscar',
  standalone: true,
  imports: [FormsModule, DatePipe, ButtonModule, InputTextModule, PaginatorModule, TagModule],
  templateUrl: './ocr-buscar.html',
  styleUrl: './ocr-buscar.css',
})
export class OcrBuscar implements OnDestroy {
  private readonly service = inject(OcrApiService);

  codigo = '';

  readonly imagens = signal<ImagemResultado[]>([]);
  readonly carregando = signal(false);
  readonly pesquisado = signal(false);
  readonly erro = signal<string | null>(null);

  readonly totalRecords = signal(0);
  readonly first = signal(0);
  readonly rows = signal(12);

  private codigoPesquisado = '';

  private pesquisaSubscription?: Subscription;
  private imagensSubscription?: Subscription;

  pesquisar(): void {
    const codigo = this.codigo.trim();

    if (!codigo) return;

    this.codigoPesquisado = codigo;

    this.buscarPagina(0);
  }

  buscarPagina(page: number): void {
    if (!this.codigoPesquisado) return;

    this.pesquisaSubscription?.unsubscribe();
    this.imagensSubscription?.unsubscribe();

    this.liberarImagens();

    this.carregando.set(true);
    this.erro.set(null);
    this.pesquisado.set(false);
    this.totalRecords.set(0);

    this.first.set(page * this.rows());

    this.pesquisaSubscription = this.service
      .buscar(this.codigoPesquisado, page, this.rows())
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (resposta) => {
          this.totalRecords.set(resposta.totalElements);

          this.imagens.set(
            resposta.content.map((imagem) => ({
              ...imagem,
              url: null,
              falhaImagem: false,
            })),
          );

          this.pesquisado.set(true);

          this.carregarMiniaturas(resposta.content);
        },

        error: () => {
          this.erro.set('Não foi possível realizar a pesquisa.');
        },
      });
  }

  private carregarMiniaturas(imagens: ImagemDto[]): void {
    this.imagensSubscription = from(imagens)
      .pipe(
        mergeMap(
          (imagem) =>
            this.service.arquivo(imagem.id).pipe(
              map((blob) => ({
                id: imagem.id,
                url: URL.createObjectURL(blob),
                falhaImagem: false,
              })),

              catchError(() =>
                of({
                  id: imagem.id,
                  url: null,
                  falhaImagem: true,
                }),
              ),
            ),

          4,
        ),
      )
      .subscribe((resultado) => {
        this.imagens.update((lista) =>
          lista.map((imagem) =>
            imagem.id === resultado.id
              ? {
                  ...imagem,
                  url: resultado.url,
                  falhaImagem: resultado.falhaImagem,
                }
              : imagem,
          ),
        );
      });
  }

  paginar(event: { page?: number; rows?: number; first?: number }): void {
    this.rows.set(event.rows ?? 12);

    const page = event.page ?? Math.floor((event.first ?? 0) / this.rows());

    this.buscarPagina(page);
  }

  private liberarImagens(): void {
    for (const imagem of this.imagens()) {
      if (imagem.url) {
        URL.revokeObjectURL(imagem.url);
      }
    }

    this.imagens.set([]);
  }

  ngOnDestroy(): void {
    this.pesquisaSubscription?.unsubscribe();
    this.imagensSubscription?.unsubscribe();

    this.liberarImagens();
  }
}
