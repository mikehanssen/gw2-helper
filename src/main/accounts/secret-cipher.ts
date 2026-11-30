import { safeStorage } from 'electron'

export interface SecretCipher {
  encrypt: (plainText: string) => string
  decrypt: (cipherText: string) => string
}

/** Encrypts secrets with the OS credential store (Keychain / DPAPI / libsecret). */
export function createSafeStorageCipher(): SecretCipher {
  function assertAvailable(): void {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Secure storage is not available on this system; refusing to store API keys.')
    }
  }

  return {
    encrypt: (plainText) => {
      assertAvailable()
      return safeStorage.encryptString(plainText).toString('base64')
    },
    decrypt: (cipherText) => {
      assertAvailable()
      return safeStorage.decryptString(Buffer.from(cipherText, 'base64'))
    }
  }
}
