import { Component, computed, inject, signal, OnDestroy } from '@angular/core';

import { Subscription, finalize } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

import { OcrMonitoramentoService } from '../ocr-monitoramento.service';
import { ImagemDto } from '../ocr.model';

@Component({
  selector: 'app-ocr-upload',
  standalone: true,
  imports: [ButtonModule, TagModule],
  templateUrl: './ocr-upload.html',
  styleUrl: './ocr-upload.css',
})
export class OcrUpload implements OnDestroy {
  private readonly monitoramentoGlobal = inject(OcrMonitoramentoService);

  readonly arquivo = signal<File | null>(null);
  readonly preview = signal<string | null>(null);
  private readonly imagemSelecionada = signal<ImagemDto | null>(null);
  readonly imagem = computed(() => {
    const item = this.imagemSelecionada();
    return item ? this.monitoramentoGlobal.acompanhamentos()[item.id]?.imagem ?? item : null;
  });

  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly acompanhando = computed(() => {
    const id = this.imagem()?.id;
    return id !== undefined && !!this.monitoramentoGlobal.acompanhamentos()[id]?.ativo;
  });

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

    this.envio = this.monitoramentoGlobal
      .enviar(arquivo)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: (imagem) => {
          this.imagemSelecionada.set(imagem);
          this.arquivo.set(null);
        },

        error: () => {
          this.erro.set('Não foi possível enviar a imagem.');
        },
      });
  }

  monitorar(id: number): void {
    this.monitoramentoGlobal.reconectar(id);
  }

  limpar(): void {
    if (this.enviando()) return;


    const url = this.preview();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.preview.set(null);
    this.arquivo.set(null);
    this.imagemSelecionada.set(null);
    this.erro.set(null);
  }

  ngOnDestroy(): void {
    this.envio?.unsubscribe();

    const url = this.preview();

    if (url) {
      URL.revokeObjectURL(url);
    }
  }
}
