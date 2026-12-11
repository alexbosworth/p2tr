const {randomBytes} = require('crypto');

const {isPrivate} = require('tiny-secp256k1');
const {pointFromScalar} = require('tiny-secp256k1');
const {privateAdd} = require('tiny-secp256k1');
const {privateNegate} = require('tiny-secp256k1');
const {signSchnorr} = require('tiny-secp256k1');
const {verifySchnorr} = require('tiny-secp256k1');
const {xOnlyPointAddTweak} = require('tiny-secp256k1');

const tweakHash = require('./tweak_hash');

const bufferAsHex = buffer => buffer.toString('hex');
const compressed = true;
const entropyLength = 32;
const {from} = Buffer;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const isHash = n => typeof n === 'string' && /^[0-9A-F]{64}$/i.test(n);
const lowSign = '02';
const xOnly = key => key.slice(lowSign.length);

/** Sign with a tweaked private key

  Public keys are expected to match the private key, compressed or x-only

  The hash to sign is expected to be from v1HashToSign with no leaf script

  Signatures exclude the sighash byte, append it for non-default sighashes

  {
    [hash]: <Tweak Hash Hex String>
    private_key: <Internal Private Key Hex String>
    public_key: <Internal Public Key Hex String>
    sign_hash: <Hash to Sign Hex String>
  }

  @throws
  <Error>

  @returns
  {
    signature: <Signature Hex String>
  }
*/
module.exports = (args = {}) => {
  if (!isHash(args.private_key)) {
    throw new Error('ExpectedPrivateKeyHexStringToSignHash');
  }

  if (!isHash(args.sign_hash)) {
    throw new Error('ExpectedHashToSignHexStringToSignHash');
  }

  const {hash} = tweakHash({hash: args.hash, public_key: args.public_key});
  const hashToSign = hexAsBuffer(args.sign_hash);
  const privateKey = hexAsBuffer(args.private_key);

  const secrets = [privateKey];

  try {
    if (!isPrivate(privateKey)) {
      throw new Error('ExpectedValidPrivateKeyToSignHash');
    }

    // Derive the public key so that parity does not rely on the passed key
    const point = pointFromScalar(privateKey, compressed);

    const publicKey = bufferAsHex(from(point));

    const keys = [publicKey, xOnly(publicKey)];

    // Signing for a different key would result in an invalid signature
    if (!keys.includes(args.public_key.toLowerCase())) {
      throw new Error('ExpectedPublicKeyForPrivateKeyToSignHash');
    }

    const isLow = publicKey.startsWith(lowSign);

    // Keys with odd public keys are negated before tweaking
    const keyToTweak = isLow ? privateKey : privateNegate(privateKey);

    secrets.push(keyToTweak);

    const signingKey = privateAdd(keyToTweak, hexAsBuffer(hash));

    // A tweak that negates the key leaves no private key to sign with
    if (!signingKey) {
      throw new Error('ExpectedValidTweakedPrivateKeyToSignHash');
    }

    secrets.push(signingKey);

    // Auxiliary randomness hardens the nonce against side channel attacks
    const entropy = randomBytes(entropyLength);

    secrets.push(entropy);

    const signature = from(signSchnorr(hashToSign, signingKey, entropy));

    // The output key is derived from the public key, not the signing key
    const output = xOnlyPointAddTweak(
      hexAsBuffer(xOnly(publicKey)),
      hexAsBuffer(hash)
    );

    // A miscomputed signature could reveal the private key
    if (!output || !verifySchnorr(hashToSign, output.xOnlyPubkey, signature)) {
      throw new Error('ExpectedValidSignatureForOutputKeyToSignHash');
    }

    return {signature: bufferAsHex(signature)};
  } finally {
    // Key bytes are cleared, although the hex string argument remains
    secrets.forEach(n => n.fill(0));
  }
};
