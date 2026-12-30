//! The webview stores only an opaque Windows-user-bound recovery receipt. No file
//! data is stored here. A lost receipt still leaves the original names in Explorer.
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::{de::DeserializeOwned, Serialize};
use std::ptr;
use windows_sys::Win32::{
    Foundation::LocalFree,
    Security::Cryptography::{
        CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
    },
};

const INVALID: &str = "This recovery record cannot be verified for this Windows account. Look for Snap Recovery in the original folder.";
const MAX_BYTES: usize = 4 * 1024 * 1024;

fn transform(data: &mut [u8], protect: bool) -> Result<Vec<u8>, String> {
    if data.is_empty() || data.len() > MAX_BYTES {
        return Err(INVALID.into());
    }
    let mut context = *b"com.saqla.thanos.recovery.v1";
    let input = CRYPT_INTEGER_BLOB {
        cbData: data.len() as u32,
        pbData: data.as_mut_ptr(),
    };
    let entropy = CRYPT_INTEGER_BLOB {
        cbData: context.len() as u32,
        pbData: context.as_mut_ptr(),
    };
    let mut output = CRYPT_INTEGER_BLOB::default();
    // SAFETY: inputs outlive these synchronous calls. DPAPI owns the returned allocation,
    // which is copied and released exactly once using LocalFree.
    unsafe {
        let ok = if protect {
            CryptProtectData(
                &input,
                ptr::null(),
                &entropy,
                ptr::null(),
                ptr::null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut output,
            )
        } else {
            CryptUnprotectData(
                &input,
                ptr::null_mut(),
                &entropy,
                ptr::null(),
                ptr::null(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut output,
            )
        };
        if ok == 0 || output.pbData.is_null() {
            return Err(INVALID.into());
        }
        let bytes = std::slice::from_raw_parts(output.pbData, output.cbData as usize).to_vec();
        LocalFree(output.pbData.cast());
        Ok(bytes)
    }
}

pub fn seal<T: Serialize>(value: &T) -> Result<String, String> {
    let mut data = serde_json::to_vec(value).map_err(|_| INVALID)?;
    transform(&mut data, true).map(|v| STANDARD.encode(v))
}

pub fn unseal<T: DeserializeOwned>(token: &str) -> Result<T, String> {
    if token.len() > MAX_BYTES * 2 {
        return Err(INVALID.into());
    }
    let mut data = STANDARD.decode(token).map_err(|_| INVALID)?;
    serde_json::from_slice(&transform(&mut data, false)?).map_err(|_| INVALID.to_string())
}
