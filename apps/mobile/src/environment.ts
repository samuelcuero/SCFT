import Config from 'react-native-config';

const EMULATOR_DEFAULT = 'http://10.0.2.2:4001/api/v1';

function allowsHttp() {
  return __DEV__ || Config.SCTF_MOBILE_ALLOW_HTTP === 'true';
}

export function getApiBaseUrl() {
  const configured = Config.SCTF_MOBILE_API_URL?.trim();
  const value = (configured || (__DEV__ ? EMULATOR_DEFAULT : '')).replace(/\/$/, '');
  if (!value) throw new Error('SCTF_MOBILE_API_URL es obligatoria en builds de producción.');
  if (!/^https?:\/\//i.test(value)) throw new Error('SCTF_MOBILE_API_URL debe ser una URL HTTP o HTTPS.');
  if (!allowsHttp() && !value.startsWith('https://')) throw new Error('La app exige HTTPS. Para pruebas locales, configure SCTF_MOBILE_ALLOW_HTTP=true y recompile.');
  return value;
}

export function assertSafeIngestionUrl(value: string) {
  let resolved = value;
  if (allowsHttp() && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(value)) {
    const reachableOrigin = getApiBaseUrl().match(/^https?:\/\/[^/]+/i)?.[0];
    if (reachableOrigin) resolved = value.replace(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, reachableOrigin);
  }
  if (!/^https?:\/\//i.test(resolved)) throw new Error('La URL de ingesta SCTF no es válida.');
  if (!allowsHttp() && !resolved.startsWith('https://')) throw new Error('La ingesta exige HTTPS. Para pruebas locales, configure SCTF_MOBILE_ALLOW_HTTP=true y recompile.');
  return resolved;
}
