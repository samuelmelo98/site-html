
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs/operators';

import { LoaderService } from '../layout/ui/services/loader.service';
import { SKIP_GLOBAL_LOADER } from './skip-global-loader.token';

export const loaderInterceptor: HttpInterceptorFn = (req, next) => {

  const SILENT_URLS = [
    '/auth/refresh',
    '/health'
  ];

  // Operações em segundo plano não bloqueiam a interface.
  if (req.context.get(SKIP_GLOBAL_LOADER)) {
    return next(req);
  }

  if (SILENT_URLS.some((url) => req.url.includes(url))) {
    return next(req);
  }

  const loader = inject(LoaderService);

  loader.show();

  return next(req).pipe(
    finalize(() => loader.hide())
  );
};

