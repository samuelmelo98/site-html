import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { BackendVersion } from './backend-version.model';

@Injectable({
  providedIn: 'root',
})
export class BackendVersionService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/version`;

  getVersion(): Observable<BackendVersion> {
    return this.http.get<BackendVersion>(this.apiUrl);
  }
}
