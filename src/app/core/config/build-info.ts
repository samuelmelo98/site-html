export interface BuildInfo {
  readonly application: string;
  readonly version: string;
  readonly commit: string;
  readonly buildTime: string;
}

export const BUILD_INFO: BuildInfo = Object.freeze({
  application: 'site-html',
  version: typeof APP_VERSION !== 'undefined'
    ? APP_VERSION : 'dev',
  commit: typeof APP_COMMIT !== 'undefined'
    ? APP_COMMIT : 'local',
  buildTime: typeof APP_BUILD_TIME !== 'undefined'
    ? APP_BUILD_TIME : 'local'
});
