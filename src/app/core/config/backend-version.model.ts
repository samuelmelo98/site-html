export interface BackendVersion {
  readonly application: string;
  readonly version: string;
  readonly commit: string;
  readonly buildTime: string;
}
