import * as Keychain from 'react-native-keychain';

const SERVICE = 'org.sctf.mobile.tracker';

export async function saveCredential(credential: string) {
  await Keychain.setGenericPassword('sctf-device', credential, {
    service: SERVICE,
    storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
  });
}

export async function loadCredential() {
  const saved = await Keychain.getGenericPassword({ service: SERVICE });
  return saved ? saved.password : null;
}

export async function clearCredential() {
  await Keychain.resetGenericPassword({ service: SERVICE });
}
