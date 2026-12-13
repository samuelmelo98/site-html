import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';

import { permissionGuard } from '../app/features/security/guards/permission.guard';

import { PERMISSOES } from '../app/features/security/model/permissoes';

export const routes: Routes = [
  /*
   * ROTAS PÚBLICAS
   */

  {
    path: 'consulta/os/:numero',
    loadComponent: () =>
      import('./features/consulta-ordem-servico/pages/consulta-ordem-servico.component').then(
        (m) => m.ConsultaOrdemServicoComponent,
      ),
    data: {
      public: true,
    },
  },

  {
    path: 'validacao/:codigo',
    loadComponent: () =>
      import('./features/validacao/validacao-component').then((m) => m.ValidacaoComponent),
    data: {
      public: true,
    },
  },

  {
    path: 'acesso-negado',
    loadComponent: () =>
      import('./features/security/pages/acesso-negado.component').then(
        (m) => m.AcessoNegadoComponent,
      ),
    data: {
      public: true,
    },
  },

  /*
   * ROTAS AUTENTICADAS
   */

  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },

  {
    path: 'relatorios',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/relatorios/relatorios.routes').then((m) => m.RELATORIOS_ROUTES),
  },

  {
    path: 'cliente',

    canActivate: [authGuard],

    loadChildren: () => import('./features/cliente/cliente.routes').then((m) => m.CLIENTE_ROUTES),
  },

  {
    path: 'vendas',

    loadChildren: () => import('./features/vendas/venda.routes').then((m) => m.VENDA_ROUTES),
  },

  {
    path: 'cliente-cpf',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/cliente-cpf/cliente.routes').then((m) => m.CLIENTE_ROUTES_CPF),
  },

  {
    path: 'aparelho',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/aparelho/aparelho.routes').then((m) => m.APARELHO_ROUTES),
  },

  {
    path: 'users',
    canActivate: [authGuard],
    loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES),
  },

  {
    path: 'ordem-servico',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/ordem-servico/ordem-servico.routes').then((m) => m.ORDEM_SERVICO_ROUTES),
  },

  {
    path: 'vendas-kotlin',
    loadComponent: () =>
      import('./features/vendas-kotlin/vendas-kotlin.component').then(
        (m) => m.VendasKotlinComponent,
      ),
    data: {
      title: 'Vendas Kotlin',
    },
  },

  {
    path: 'ocr',

    children: [
      {
        path: '',
        redirectTo: 'buscar',
        pathMatch: 'full',
      },

      {
        path: 'upload',

        loadComponent: () =>
          import('./features/ocr/ocr-upload/ocr-upload').then((m) => m.OcrUpload),
      },

      {
        path: 'buscar',

        loadComponent: () =>
          import('./features/ocr/ocr-buscar/ocr-buscar').then((m) => m.OcrBuscar),
      },
    ],
  },

  /*
   * ROTA PADRÃO
   */

  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },

  /*
   * ADMINISTRAÇÃO - TEMPLATES DE DOCUMENTOS
   */

  {
    path: 'admin/documento-templates',

    canActivate: [authGuard, permissionGuard],

    data: {
      permissoes: [PERMISSOES.DOCUMENTO_TEMPLATE.VISUALIZAR],
    },

    loadComponent: () =>
      import('./features/editor-templates/documento-template-editor.component').then(
        (m) => m.DocumentoTemplateEditorComponent,
      ),
  },
];
