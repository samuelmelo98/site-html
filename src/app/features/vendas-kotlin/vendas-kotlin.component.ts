import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription } from 'rxjs';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TableLazyLoadEvent } from 'primeng/table';

import { VendasKotlinService } from './vendas-kotlin.service';

import { CriarVendaRequest, VendaResponse, TipoVenda, FormaPagamento } from './vendas-kotlin.model';

@Component({
  selector: 'app-vendas-kotlin',
  standalone: true,
  imports: [DatePipe, FormsModule, CardModule, ButtonModule, SelectModule, TableModule, TagModule],
  templateUrl: './vendas-kotlin.component.html',
  styleUrl: './vendas-kotlin.component.scss',
})
export class VendasKotlinComponent implements OnInit {
  private readonly service = inject(VendasKotlinService);
  private readonly destroyRef = inject(DestroyRef);

  private consulta?: Subscription;

  readonly vendas = signal<VendaResponse[]>([]);
  readonly carregando = signal(false);
  readonly salvando = signal(false);

  readonly totalRegistros = signal(0);
  readonly primeiraLinha = signal(0);
  readonly tamanhoPagina = signal(10);

  readonly mensagemSucesso = signal('');
  readonly erroCadastro = signal('');
  readonly erroListagem = signal('');

  tipoVenda: TipoVenda = 'BALCAO';
  formaPagamento: FormaPagamento = 'PIX';

  readonly tiposVenda = [
    { label: 'Balcão', value: 'BALCAO' },
    { label: 'Entrega', value: 'ENTREGA' },
  ];

  readonly formasPagamento = [
    { label: 'Dinheiro', value: 'DINHEIRO' },
    { label: 'PIX', value: 'PIX' },
    { label: 'Cartão de crédito', value: 'CARTAO_CREDITO' },
    { label: 'Cartão de débito', value: 'CARTAO_DEBITO' },
    { label: 'Outro', value: 'OUTRO' },
  ];

  ngOnInit(): void {
    this.listar();
  }

  listar(event?: TableLazyLoadEvent): void {
    const first = event?.first ?? this.primeiraLinha();
    const rows = event?.rows ?? this.tamanhoPagina();
    const page = Math.floor(first / rows);

    this.consulta?.unsubscribe();

    this.primeiraLinha.set(first);
    this.tamanhoPagina.set(rows);

    this.carregando.set(true);
    this.erroListagem.set('');

    this.consulta = this.service
      .listar(page, rows)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.carregando.set(false)),
      )
      .subscribe({
        next: (response) => {
          this.vendas.set(response.content);
          this.totalRegistros.set(response.page.totalElements);
        },
        error: (erro: HttpErrorResponse) => {
          this.erroListagem.set(this.tratarErro(erro));
        },
      });
  }

  cadastrar(): void {
    if (this.salvando()) {
      return;
    }

    const request: CriarVendaRequest = {
      tipoVenda: this.tipoVenda,
      formaPagamento: this.formaPagamento,
    };

    this.salvando.set(true);
    this.mensagemSucesso.set('');
    this.erroCadastro.set('');

    this.service
      .criar(request)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.salvando.set(false)),
      )
      .subscribe({
        next: (venda) => {
          this.mensagemSucesso.set(`Venda #${venda.id} cadastrada com sucesso!`);

          this.limparFormulario();

          this.primeiraLinha.set(0);

          this.listar({
            first: 0,
            rows: this.tamanhoPagina(),
          });
        },
        error: (erro: HttpErrorResponse) => {
          this.erroCadastro.set(this.tratarErro(erro));
        },
      });
  }

  limparFormulario(): void {
    this.tipoVenda = 'BALCAO';
    this.formaPagamento = 'PIX';
  }

  getTipoVenda(tipo: TipoVenda): string {
    return this.tiposVenda.find((item) => item.value === tipo)?.label ?? tipo;
  }

  getFormaPagamento(forma: FormaPagamento): string {
    return this.formasPagamento.find((item) => item.value === forma)?.label ?? forma;
  }

  private tratarErro(erro: HttpErrorResponse): string {
    switch (erro.status) {
      case 0:
        return 'Não foi possível comunicar com o servidor.';

      case 400:
        return 'Verifique os dados informados.';

      case 401:
        return 'Sessão inválida ou expirada.';

      case 403:
        return 'Você não possui permissão para esta operação.';

      case 404:
        return 'Recurso não encontrado.';

      case 500:
        return 'Erro interno no backend. Verifique os logs do servidor.';

      case 503:
        return 'Serviço temporariamente indisponível.';

      default:
        return `Falha na operação. HTTP ${erro.status}.`;
    }
  }
}
