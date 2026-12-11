# Versions

## 5.1.0

- `signLeafHash`: Add method to sign a hash for a script path spend

## 5.0.0

### Breaking Changes

- `controlBlock`: `external_key` must be the output key for the internal key
    and script branches, a key that does not match is no longer accepted

## 4.0.0

### Breaking Changes

- `controlBlock`: `external_key` must be a compressed public key, x-only keys
    are no longer accepted
- `controlBlock`, `hashForTree`: Branches must be scripts or arrays of one or
    two branches, a missing right branch is no longer treated as a single leaf
- `signHash`: `public_key` must be the public key of `private_key`
- `signHash`: Signatures now use auxiliary randomness and are no longer
    deterministic
- `signHash`, `tweakHash`, `v1OutputScript`: Uncompressed public keys are no
    longer accepted, public keys must be compressed or x-only
- `controlBlock`, `hashForTree`, `leafHash`, `v1HashToSign`: An explicit
    leaf version of 0 is no longer replaced with the default version, and
    leaf version 80 (0x50, the annex tag) is no longer accepted. Stored
    trees and leaves with `version: 0` that relied on the default should
    drop `version` or use 192 to keep their previous hashes
- `v1HashToSign`: `spends` must have an entry for every transaction input,
    including when signing with `SIGHASH_ANYONECANPAY`

## 3.0.0

- `v1HashToSign`: Add method to calculate the v1 transaction hash to sign

### Breaking Changes

- Node 22 or higher is now required

## 2.0.0

### Breaking Changes

- Node 16 or higher is now required

## 1.3.3

- `tweakHash`: Add support for passing an already x-only public key
- `v1OutputScript`: Add support for passing an already x-only public key

## 1.3.1

- `v1OutputScript`: Add `external_key` to return the external public key

## 1.2.0

- `signHash`: Add method to sign using the tweaked key
- `v1OutputScript`: Add method to derive an output script

## 1.1.0

- `controlBlock`: Add method to derive control block for a script spend witness

## 1.0.0

- `hashForTree`: Add method to calculate a root hash for a tree of scripts
- `leafHash`: Add method to calculate hash for a leaf script
- `tweakHash`: Add method to tweak a public key with a hash
