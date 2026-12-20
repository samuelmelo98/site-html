import { Injectable, inject, signal } from '@angular/core';
import { Observable, ReplaySubject, Subscription, concatWith, defer, finalize, retry, takeWhile, throwError, timer } from 'rxjs';
import { OcrApiService } from './ocr-api.service';
import { ImagemDto } from './ocr.model';

export interface OcrAcompanhamento {
  imagem: ImagemDto;
  ativo: boolean;
}
export interface OcrAviso {
  id: number;
  tipo: 'success' | 'error' | 'warn' | 'info';
  titulo: string;
  detalhe: string;
}

@Injectable({ providedIn: 'root' })
export class OcrMonitoramentoService {
  private readonly api = inject(OcrApiService);
  private readonly conexoes = new Map<number, Subscription>();
  private readonly envios = new Set<Subscription>();
  private readonly estado = signal<Record<number, OcrAcompanhamento>>({});
  private readonly listaAvisos = signal<OcrAviso[]>([]);
  private proximoAviso = 0;
  readonly acompanhamentos = this.estado.asReadonly();
  readonly avisos = this.listaAvisos.asReadonly();

  // O serviço possui o upload. Destruir a página não cancela a operação.
  enviar(arquivo: File): Observable<ImagemDto> {
    const resposta = new ReplaySubject<ImagemDto>(1);
    const tarefa = new Subscription();
    this.envios.add(tarefa);
    tarefa.add(this.api.upload(arquivo).pipe(
      finalize(() => this.envios.delete(tarefa)),
    ).subscribe({
      next: imagem => {
        this.acompanhar(imagem);
        resposta.next(imagem);
      },
      error: erro => {
        this.aviso('error', 'Falha no envio OCR', arquivo.name);
        resposta.error(erro);
      },
      complete: () => resposta.complete(),
    }));
    tarefa.add(() => resposta.complete());
    return resposta.asObservable();
  }

  acompanhar(imagem: ImagemDto): void {
    const id = imagem.id;
    if (this.conexoes.has(id)) return;
    if (this.terminal(imagem)) {
      this.atualizar(imagem, false);
      this.aviso(imagem.status === 'PROCESSADO' ? 'success' : 'error',
        imagem.status === 'PROCESSADO' ? 'Imagem já processada' : 'Imagem já está com erro',
        `#${id} — ${imagem.nomeArquivo}`);
      return;
    }
    this.atualizar(imagem, true);
    this.aviso('info', 'OCR em segundo plano', `#${id} — ${imagem.nomeArquivo}`);
    this.conectar(id);
  }

  reconectar(id: number): void {
    const atual = this.estado()[id];
    if (!atual || this.terminal(atual.imagem) || this.conexoes.has(id)) return;
    this.atualizar(atual.imagem, true);
    this.conectar(id);
  }

  private conectar(id: number): void {
    const tarefa = new Subscription();
    this.conexoes.set(id, tarefa);
    tarefa.add(this.api.eventos(id).pipe(
      concatWith(defer(() => throwError(() => new Error('Conexão SSE encerrada')))),
      retry({ count: 3, delay: (erro, n) => {
        if ([401, 403, 404].includes(erro?.status)) return throwError(() => erro);
        return timer(n * 1000);
      }}),
      takeWhile(imagem => !this.terminal(imagem), true),
      finalize(() => {
        if (this.conexoes.get(id) !== tarefa) return;
        this.conexoes.delete(id);
        const atual = this.estado()[id];
        if (atual) this.atualizar(atual.imagem, false);
      }),
    ).subscribe({
      next: imagem => {
        const terminou = this.terminal(imagem);
        this.atualizar(imagem, !terminou);
        if (terminou) this.aviso(imagem.status === 'PROCESSADO' ? 'success' : 'error',
          imagem.status === 'PROCESSADO' ? 'OCR concluído com sucesso' : 'Erro no processamento OCR',
          `#${id} — ${imagem.nomeArquivo}`);
      },
      error: () => this.aviso('warn', 'Acompanhamento OCR interrompido',
        `Imagem #${id}. O processamento continua no servidor. Reconecte na tela de upload.`),
    }));
  }

  private terminal(imagem: ImagemDto): boolean {
    return imagem.status === 'PROCESSADO' || imagem.status === 'ERRO';
  }
  private atualizar(imagem: ImagemDto, ativo: boolean): void {
    this.estado.update(anterior => ({ ...anterior, [imagem.id]: { imagem, ativo } }));
  }
  private aviso(tipo: OcrAviso['tipo'], titulo: string, detalhe: string): void {
    const aviso = { id: ++this.proximoAviso, tipo, titulo, detalhe };
    this.listaAvisos.update(avisos => [...avisos, aviso].slice(-6));
  }
  dispensar(id: number): void {
    this.listaAvisos.update(avisos => avisos.filter(aviso => aviso.id !== id));
  }
  // Chamar no logout/troca de identidade antes de navegar ou redirecionar.
  cancelarTodos(): void {
    const tarefas = [...this.conexoes.values(), ...this.envios];
    this.conexoes.clear();
    this.envios.clear();
    tarefas.forEach(tarefa => tarefa.unsubscribe());
    this.estado.set({});
    this.listaAvisos.set([]);
  }
}
