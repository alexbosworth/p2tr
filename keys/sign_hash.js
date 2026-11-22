const {randomBytes} = require('crypto');

const {isPrivate} = require('tiny-secp256k1');
const {pointFromScalar} = require('tiny-secp256k1');
const {privateAdd} = require('tiny-secp256k1');
const {privateNegate} = require('tiny-secp256k1');
const {signSchnorr} = require('tiny-secp256k1');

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
module.exports = args => {
  if (!isHash(args.private_key)) {
    throw new Error('ExpectedPrivateKeyHexStringToSignHash');
  }

  if (!isHash(args.sign_hash)) {
    throw new Error('ExpectedHashToSignHexStringToSignHash');
  }

  const {hash} = tweakHash({hash: args.hash, public_key: args.public_key});
  const hashToSign = hexAsBuffer(args.sign_hash);
  const privateKey = hexAsBuffer(args.private_key);

  if (!isPrivate(privateKey)) {
    throw new Error('ExpectedValidPrivateKeyToSignHash');
  }

  // Derive the public key so that parity does not rely on the passed key
  const publicKey = bufferAsHex(from(pointFromScalar(privateKey, compressed)));

  const keys = [publicKey, xOnly(publicKey)];

  // Signing for a different key would result in an invalid signature
  if (!keys.includes(args.public_key.toLowerCase())) {
    throw new Error('ExpectedPublicKeyForPrivateKeyToSignHash');
  }

  const isLow = publicKey.startsWith(lowSign);

  // Keys with odd public keys are negated before tweaking
  const keyToTweak = isLow ? privateKey : from(privateNegate(privateKey));

  const signingKey = privateAdd(keyToTweak, hexAsBuffer(hash));

  // Auxiliary randomness hardens the nonce against side channel attacks
  const entropy = randomBytes(entropyLength);

  const signature = from(signSchnorr(hashToSign, signingKey, entropy));

  return {signature: bufferAsHex(signature)};
};
