export type TipoVenda = 'BALCAO' | 'ENTREGA';

export type FormaPagamento = 'DINHEIRO' | 'PIX' | 'CARTAO_CREDITO' | 'CARTAO_DEBITO' | 'OUTRO';

export interface CriarVendaRequest {
  tipoVenda: TipoVenda;
  formaPagamento: FormaPagamento;
}

export interface VendaResponse extends CriarVendaRequest {
  id: number;
  dataVenda: string;
}

export interface PaginaVenda {
  content: VendaResponse[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}
