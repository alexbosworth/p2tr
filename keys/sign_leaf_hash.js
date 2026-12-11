const {randomBytes} = require('crypto');

const {isPrivate} = require('tiny-secp256k1');
const {pointFromScalar} = require('tiny-secp256k1');
const {signSchnorr} = require('tiny-secp256k1');
const {verifySchnorr} = require('tiny-secp256k1');

const bufferAsHex = buffer => buffer.toString('hex');
const compressed = true;
const entropyLength = 32;
const {from} = Buffer;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const isHash = n => typeof n === 'string' && /^[0-9A-F]{64}$/i.test(n);
const xOnly = key => key.subarray(1);

/** Sign for a script path spend with the private key of a leaf script key

  The hash to sign is expected to be from v1HashToSign with the leaf script

  The private key is expected as is, not tweaked or negated for key parity

  Signatures exclude the sighash byte, append it for non-default sighashes

  {
    private_key: <Leaf Script Key Private Key Hex String>
    sign_hash: <Script Path Spend Hash to Sign Hex String>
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
    throw new Error('ExpectedPrivateKeyHexStringToSignLeafHash');
  }

  if (!isHash(args.sign_hash)) {
    throw new Error('ExpectedHashToSignHexStringToSignLeafHash');
  }

  const hashToSign = hexAsBuffer(args.sign_hash);
  const privateKey = hexAsBuffer(args.private_key);

  const secrets = [privateKey];

  try {
    if (!isPrivate(privateKey)) {
      throw new Error('ExpectedValidPrivateKeyToSignLeafHash');
    }

    // Leaf scripts reference keys as x-only public keys
    const publicKey = xOnly(from(pointFromScalar(privateKey, compressed)));

    // Auxiliary randomness hardens the nonce against side channel attacks
    const entropy = randomBytes(entropyLength);

    secrets.push(entropy);

    const signature = from(signSchnorr(hashToSign, privateKey, entropy));

    // A miscomputed signature could reveal the private key
    if (!verifySchnorr(hashToSign, publicKey, signature)) {
      throw new Error('ExpectedValidSignatureForPublicKeyToSignLeafHash');
    }

    return {signature: bufferAsHex(signature)};
  } finally {
    // Key bytes are cleared, although the hex string argument remains
    secrets.forEach(n => n.fill(0));
  }
};
