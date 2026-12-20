import { Component, inject } from '@angular/core';
import { OcrMonitoramentoService } from './ocr-monitoramento.service';

@Component({
  selector: 'app-ocr-notificacoes',
  standalone: true,
  template: `
    <aside class="avisos" aria-label="Notificações OCR" aria-live="polite">
      @for (aviso of monitor.avisos(); track aviso.id) {
        <article class="aviso" [class.sucesso]="aviso.tipo === 'success'"
          [class.falha]="aviso.tipo === 'error'" [class.alerta]="aviso.tipo === 'warn'">
          <div><strong>{{ aviso.titulo }}</strong><p>{{ aviso.detalhe }}</p></div>
          <button type="button" aria-label="Fechar notificação" (click)="monitor.dispensar(aviso.id)">×</button>
        </article>
      }
    </aside>
  `,
  styles: [`
    :host { position: fixed; top: 1rem; right: 1rem; z-index: 12000; pointer-events: none; }
    .avisos { display: grid; gap: .65rem; width: min(24rem, calc(100vw - 2rem)); }
    .aviso { display: flex; align-items: flex-start; justify-content: space-between; gap: .75rem;
      padding: .9rem 1rem; border: 1px solid var(--p-content-border-color, #cbd5e1);
      border-left: 4px solid #2563eb; border-radius: .6rem;
      background: var(--p-content-background, #fff); color: var(--p-text-color, #1e293b);
      box-shadow: 0 5px 20px #0002; pointer-events: auto; overflow-wrap: anywhere; }
    .sucesso { border-left-color: #16a34a; } .falha { border-left-color: #dc2626; }
    .alerta { border-left-color: #d97706; } p { margin: .35rem 0 0; font-size: .875rem; }
    button { border: 0; background: transparent; color: inherit; cursor: pointer;
      font-size: 1.4rem; line-height: 1; padding: .2rem; }
  `],
})
export class OcrNotificacoesComponent {
  readonly monitor = inject(OcrMonitoramentoService);
}
