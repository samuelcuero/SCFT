declare module 'react-native-config' {
  export interface NativeConfig {
    SCTF_MOBILE_API_URL?: string;
    SCTF_MOBILE_ALLOW_HTTP?: string;
  }
  const Config: NativeConfig;
  export default Config;
}
