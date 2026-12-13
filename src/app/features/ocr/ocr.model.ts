export type OcrStatus = 'PENDENTE' | 'PROCESSANDO' | 'PROCESSADO' | 'ERRO';

export interface ImagemDto {
  id: number;
  nomeArquivo: string;
  status: OcrStatus;
  criadoEm: string;
  processadoEm: string | null;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}
