const findPath = require('./find_path');
const leafHash = require('./leaf_hash');
const scriptTree = require('./script_tree');
const v1OutputScript = require('./v1_output_script');

const bufferAsHex = buffer => buffer.toString('hex');
const {concat} = Buffer;
const defaultInternalKey = '50929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0';
const defaultVersion = 192;
const {from} = Buffer;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const isExternal = n => isString(n) && /^0[23][0-9A-F]{64}$/i.test(n);
const isKey = n => isString(n) && /^(0[23])?[0-9A-F]{64}$/i.test(n);
const isString = n => typeof n === 'string';
const parity = key => key.startsWith('03') ? 1 : 0;
const shortKey = key => key.length === 32 ? key : key.subarray(1);

/** Assemble a control block for a leaf script spend

  External key is expected to be the output key of the internal key and tree

  Script branches are expected to be scripts or arrays of one or two branches

  {
    external_key: <External Compressed Public Key Hex String>
    [internal_key]: <Internal Public Key Hex String>
    leaf_script: <Leaf Script Hex String>
    [leaf_version]: <Leaf Script Version Number>
    script_branches: <Script Branches Object>
  }

  @throws
  <Error>

  @returns
  {
    block: <Control Block Hex String>
  }
*/
module.exports = (args = {}) => {
  // The parity of the output key cannot be determined from an x-only key
  if (!isExternal(args.external_key)) {
    throw new Error('ExpectedCompressedExternalKeyToAssembleControlBlock');
  }

  if (!!args.internal_key && !isKey(args.internal_key)) {
    throw new Error('ExpectedInternalKeyHexStringToAssembleControlBlock');
  }

  const {hash} = leafHash({
    script: args.leaf_script,
    version: args.leaf_version,
  });

  const tree = scriptTree({branches: args.script_branches});

  const path = findPath({hash, tree});

  // Only a tree that is a single leaf has no path up to the root hash
  if (!path.length && tree.hash !== hash) {
    throw new Error('ExpectedLeafScriptInBranchesToAssembleControlBlock');
  }

  const internalKey = args.internal_key || defaultInternalKey;

  const output = v1OutputScript({hash: tree.hash, internal_key: internalKey});

  // A block for a different output key would fail to validate on spending
  if (output.external_key !== args.external_key.toLowerCase()) {
    throw new Error('ExpectedExternalKeyForTreeToAssembleControlBlock');
  }

  // Control blocks reference the internal key as an x-only public key
  const elements = concat([
    from([(args.leaf_version ?? defaultVersion) | parity(args.external_key)]),
    shortKey(hexAsBuffer(internalKey)),
  ]);

  const hashes = concat(path.map(hexAsBuffer).reverse());

  return {block: bufferAsHex(concat([elements, hashes]))};
};
