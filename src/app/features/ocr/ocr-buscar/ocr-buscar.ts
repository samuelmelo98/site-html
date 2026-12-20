import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';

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
export class OcrBuscar implements OnInit, OnDestroy {
  private readonly service = inject(OcrApiService);

  codigo = '';

  readonly imagens = signal<ImagemResultado[]>([]);
  readonly carregando = signal(false);
  readonly pesquisado = signal(false);
  readonly erro = signal<string | null>(null);

  readonly totalRecords = signal(0);
  readonly first = signal(0);
  readonly rows = signal(5);

  readonly filtroAtivo = signal('');

  private pesquisaSubscription?: Subscription;
  private imagensSubscription?: Subscription;

  ngOnInit(): void {
    this.buscarPagina(0);
  }

  pesquisar(): void {
    this.filtroAtivo.set(this.codigo.trim());
    this.totalRecords.set(0);
    this.buscarPagina(0);
  }

  limparFiltro(): void {
    this.codigo = '';
    this.pesquisar();
  }

  buscarPagina(page: number): void {
    this.pesquisaSubscription?.unsubscribe();
    this.imagensSubscription?.unsubscribe();

    this.liberarImagens();

    this.carregando.set(true);
    this.erro.set(null);
    this.pesquisado.set(false);

    this.first.set(page * this.rows());

    const filtro = this.filtroAtivo();
    const consulta = filtro
      ? this.service.buscar(filtro, page, this.rows())
      : this.service.listar(page);

    this.pesquisaSubscription = consulta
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
          this.totalRecords.set(0);
          this.erro.set('Não foi possível carregar as imagens.');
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

          2,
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
