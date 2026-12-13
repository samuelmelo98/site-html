import { Component, inject, signal, OnDestroy } from '@angular/core';

import { Subscription, timer, exhaustMap, takeWhile, finalize } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

import { OcrApiService } from '../ocr-api.service';
import { ImagemDto } from '../ocr.model';

@Component({
  selector: 'app-ocr-upload',
  standalone: true,
  imports: [ButtonModule, TagModule],
  templateUrl: './ocr-upload.html',
  styleUrl: './ocr-upload.css',
})
export class OcrUpload implements OnDestroy {
  private readonly service = inject(OcrApiService);

  readonly arquivo = signal<File | null>(null);
  readonly preview = signal<string | null>(null);
  readonly imagem = signal<ImagemDto | null>(null);

  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);

  private monitoramento?: Subscription;
  private envio?: Subscription;

  selecionarArquivo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];

    if (!arquivo || this.enviando()) return;

    if (!arquivo.type.startsWith('image/')) {
      this.erro.set('Selecione uma imagem válida.');
      input.value = '';
      return;
    }

    this.limpar();

    this.arquivo.set(arquivo);
    this.preview.set(URL.createObjectURL(arquivo));

    input.value = '';
  }

  upload(): void {
    const arquivo = this.arquivo();

    if (!arquivo || this.enviando()) return;

    this.enviando.set(true);
    this.erro.set(null);

    this.envio = this.service
      .upload(arquivo)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: (imagem) => {
          this.imagem.set(imagem);
          this.arquivo.set(null);
          this.monitorar(imagem.id);
        },

        error: () => {
          this.erro.set('Não foi possível enviar a imagem.');
        },
      });
  }

  monitorar(id: number): void {
    this.monitoramento?.unsubscribe();

    this.monitoramento = timer(0, 2500)
      .pipe(
        exhaustMap(() => this.service.detalhe(id)),

        takeWhile(
          (imagem) => imagem.status === 'PENDENTE' || imagem.status === 'PROCESSANDO',
          true,
        ),
      )
      .subscribe({
        next: (imagem) => this.imagem.set(imagem),

        error: () => this.erro.set('Não foi possível consultar o status.'),
      });
  }

  limpar(): void {
    if (this.enviando()) return;

    this.monitoramento?.unsubscribe();

    const url = this.preview();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.preview.set(null);
    this.arquivo.set(null);
    this.imagem.set(null);
    this.erro.set(null);
  }

  ngOnDestroy(): void {
    this.envio?.unsubscribe();
    this.monitoramento?.unsubscribe();

    const url = this.preview();

    if (url) {
      URL.revokeObjectURL(url);
    }
  }
}
