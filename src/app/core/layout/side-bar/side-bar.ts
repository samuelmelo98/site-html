import { Component, Input, OnInit, inject, signal } from '@angular/core';

import { RouterModule } from '@angular/router';

import { HttpClient } from '@angular/common/http';

import { CommonModule } from '@angular/common';

import { UserPanel } from '../user-panel/user-panel';

import { KeycloakService } from '../../auth/keycloak.service';

import { UserProfile } from '../../auth/models/user-profile';

import { environment } from '../../../../environments/environment';

import { AuthStore } from '../../../../app/features/security/store/auth.store';

import { PERMISSOES } from '../../../../app/features/security/model/permissoes';

import { BUILD_INFO } from '../../config/build-info';

import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, timeout } from 'rxjs';

import { BackendVersionService } from '../../config/backend-version.service';

@Component({
  selector: 'app-side-bar',

  standalone: true,

  imports: [RouterModule, UserPanel, CommonModule],

  templateUrl: './side-bar.html',

  styleUrl: './side-bar.css',
})
export class SideBar implements OnInit {
  @Input()
  open = true;

  private readonly http = inject(HttpClient);

  private readonly keycloak = inject(KeycloakService);

  private readonly authStore = inject(AuthStore);

  readonly PERMISSOES = PERMISSOES;

  readonly buildInfo = BUILD_INFO;

  userProfile = signal<UserProfile | null>(null);

  documentosOpen = true;

  adminOpen = false;

  private readonly API = `${environment.apiUrl}/usuarios`;

  private readonly backendVersionService = inject(BackendVersionService);

  readonly backendVersion = toSignal(
    this.backendVersionService.getVersion().pipe(
      timeout(5000),
      catchError(() => of(null)),
    ),
  );

  ngOnInit(): void {
    this.carregarPerfil();
  }

  pode(permissao: string): boolean {
    return this.authStore.possuiPermissao(permissao);
  }

  carregarPerfil(): void {
    this.http.get<UserProfile>(`${this.API}/me`).subscribe({
      next: (user) => {
        if (user.avatar?.startsWith('/')) {
          user.avatar = `${environment.apiUrl}${user.avatar}`;
        }

        this.userProfile.set(user);
      },

      error: (err) => {
        console.error('Erro ao carregar perfil', err);
      },
    });
  }

  onLogout(): void {
    this.authStore.limpar();

    this.keycloak.logout();
  }

  onChangeVinculo(): void {
    console.log('Alterar vínculo');
  }

  onOpenSettings(): void {
    console.log('Abrir configurações');
  }
}
