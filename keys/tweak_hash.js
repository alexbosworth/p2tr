const {createHash} = require('crypto');

const {isXOnlyPoint} = require('tiny-secp256k1');

const bufferAsHex = buffer => buffer.toString('hex');
const {concat} = Buffer;
const hexAsBuffer = hex => Buffer.from(hex || '', 'hex');
const isHash = n => typeof n === 'string' && /^[0-9A-F]{64}$/i.test(n);
const isKey = n => typeof n === 'string' && /^(0[23])?[0-9A-F]{64}$/i.test(n);
const sha256 = preimage => createHash('sha256').update(preimage).digest();
const shortKey = key => key.length === 32 ? key : key.slice(1, 33);
const tweakTag = 'e80fe1639c9ca050e3af1b39c143c63e429cbceb15d940fbb5c5a1f4af57c5e9';

/** Tweak hash

  Public keys are expected to be compressed or x-only

  {
    [hash]: <Hash Hex String>
    public_key: <Public Key Hex String>
  }

  @throws
  <Error>

  @returns
  {
    hash: <Tagged Tweak Hash Hex String>
  }
*/
module.exports = (args = {}) => {
  if (!!args.hash && !isHash(args.hash)) {
    throw new Error('ExpectedScriptTreeHashHexStringToCalculateTweakHash');
  }

  // Public keys are either x-only or compressed with a leading parity byte
  if (!isKey(args.public_key)) {
    throw new Error('ExpectedPublicKeyHexStringToCalculateTweakHash');
  }

  const publicKey = shortKey(hexAsBuffer(args.public_key));

  // A key that is not a point on the curve cannot be tweaked or spent from
  if (!isXOnlyPoint(publicKey)) {
    throw new Error('ExpectedValidPublicKeyToCalculateTweakHash');
  }

  // Elements to hash over
  const elements = [
    hexAsBuffer(tweakTag),
    hexAsBuffer(tweakTag),
    publicKey,
    hexAsBuffer(args.hash),
  ];

  return {hash: bufferAsHex(sha256(concat(elements)))};
};
