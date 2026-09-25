import Config from 'react-native-config';
import { assertSafeIngestionUrl, getApiBaseUrl } from '../src/environment';

const originalUrl = Config.SCTF_MOBILE_API_URL;
const originalHttp = Config.SCTF_MOBILE_ALLOW_HTTP;
const originalDev = __DEV__;

afterEach(() => {
  Config.SCTF_MOBILE_API_URL = originalUrl;
  Config.SCTF_MOBILE_ALLOW_HTTP = originalHttp;
  Object.assign(globalThis, { __DEV__: originalDev });
});

it('allows local HTTP and rewrites API loopback ingestion for an opted-in release', () => {
  Object.assign(globalThis, { __DEV__: false });
  Config.SCTF_MOBILE_API_URL = 'http://192.168.1.20:4001/api/v1';
  Config.SCTF_MOBILE_ALLOW_HTTP = 'true';
  expect(getApiBaseUrl()).toBe(Config.SCTF_MOBILE_API_URL);
  expect(assertSafeIngestionUrl('http://localhost:4001/api/v1/telemetry/osmand'))
    .toBe('http://192.168.1.20:4001/api/v1/telemetry/osmand');
});

it('requires HTTPS for release unless local HTTP is explicitly enabled', () => {
  Object.assign(globalThis, { __DEV__: false });
  Config.SCTF_MOBILE_ALLOW_HTTP = 'false';
  Config.SCTF_MOBILE_API_URL = 'http://192.168.1.20:4001/api/v1';
  expect(getApiBaseUrl).toThrow('HTTPS');
  expect(() => assertSafeIngestionUrl('http://192.168.1.20:4001/api/v1/telemetry/osmand')).toThrow('HTTPS');
  Config.SCTF_MOBILE_API_URL = 'https://api.sctf.example/api/v1';
  expect(getApiBaseUrl()).toBe(Config.SCTF_MOBILE_API_URL);
});
