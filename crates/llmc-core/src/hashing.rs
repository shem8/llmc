//! SHA-256 over unambiguous canonical serializations.

use serde::Serialize;
use sha2::{Digest, Sha256};

/// `sha256:<hex>` of raw bytes.
pub fn digest(bytes: impl AsRef<[u8]>) -> String {
    let mut out = String::with_capacity(71);
    out.push_str("sha256:");
    for b in Sha256::digest(bytes.as_ref()) {
        out.push_str(&format!("{b:02x}"));
    }
    out
}

/// Canonical JSON: object keys sorted, no insignificant whitespace.
///
/// Going through `serde_json::Value` sorts every map, because the
/// `preserve_order` feature is not enabled (guarded by a unit test).
pub fn canonical_json<T: Serialize>(value: &T) -> String {
    serde_json::to_value(value).expect("compiler data structures serialize to JSON").to_string()
}

pub fn digest_json<T: Serialize>(value: &T) -> String {
    digest(canonical_json(value))
}

/// The hex part of a digest, shortened for display.
pub fn short(digest: &str) -> &str {
    let hex = digest.strip_prefix("sha256:").unwrap_or(digest);
    &hex[..hex.len().min(12)]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn known_vector() {
        assert_eq!(digest("abc"), "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }

    #[test]
    fn canonical_json_sorts_keys() {
        let v: serde_json::Value = serde_json::from_str(r#"{"b":1,"a":{"d":2,"c":3}}"#).unwrap();
        assert_eq!(canonical_json(&v), r#"{"a":{"c":3,"d":2},"b":1}"#);
    }
}
