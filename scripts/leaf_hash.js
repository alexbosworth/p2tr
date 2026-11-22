const {createHash} = require('crypto');

const {encodeSize} = require('./../varuint');

const bufferAsHex = buffer => buffer.toString('hex');
const annexTag = 80;
const {concat} = Buffer;
const defaultVersion = 192;
const leafTag = 'aeea8fdc4208983105734b58081d1e2638d35f1cb54008d4d357ca03be78e9ee';
const {from} = Buffer;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const isHex = n => !(n.length % 2) && /^[0-9A-F]*$/i.test(n);
const {isInteger} = Number;
const isString = n => typeof n === 'string';
const isVersion = n => isInteger(n) && n >= 0 && n <= 254 && !(n % 2);
const sha256 = preimage => createHash('sha256').update(preimage).digest();

/** Hash for leaf script

  Leaf versions are expected to be even and not 80, the annex tag

  {
    script: <Script Hex String>
    [version]: <Leaf Version Number>
  }

  @throws
  <Error>

  @returns
  {
    hash: <Hash Hex String>
  }
*/
module.exports = args => {
  if (!args || !isString(args.script) || !isHex(args.script)) {
    throw new Error('ExpectedScriptHexStringToCalculateLeafHash');
  }

  // A version of zero is a valid leaf version, unlike a missing version
  const version = args.version ?? defaultVersion;

  // The low bit of the version byte is used for the output key parity
  if (!isVersion(version)) {
    throw new Error('ExpectedEvenLeafVersionNumberToCalculateLeafHash');
  }

  // A control block starting with the annex tag is taken as an annex
  if (version === annexTag) {
    throw new Error('ExpectedNonAnnexLeafVersionToCalculateLeafHash');
  }

  const script = hexAsBuffer(args.script);

  const elements = [
    hexAsBuffer(leafTag),
    hexAsBuffer(leafTag),
    from([version]),
    hexAsBuffer(encodeSize({number: script.length}).encoded),
    script,
  ];

  return {hash: bufferAsHex(sha256(concat(elements)))};
};
