const {createHash} = require('crypto');

const decodeTransaction = require('./decode_transaction');
const {encodeSize} = require('./../varuint');
const leafHash = require('./../scripts/leaf_hash');

const {alloc} = Buffer;
const annexByte = 0x50;
const annexPresentFlag = 1;
const anyOnePaysFlag = 0x80;
const bufferAsHex = buffer => buffer.toString('hex');
const codeSeparatorPosition = Buffer.from('ffffffff', 'hex');
const {concat} = Buffer;
const defaultHashType = 0x00;
const epochByte = Buffer.from([0]);
const {from} = Buffer;
const hashTypes = [0x00, 0x01, 0x02, 0x03, 0x81, 0x82, 0x83];
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const indexLength = 4;
const {isArray} = Array;
const isHex = n => !!n && !(n.length % 2) && /^[0-9A-F]*$/i.test(n);
const isString = n => typeof n === 'string';
const isTokens = n => isSafeInteger(n) && n >= 0;
const {isInteger} = Number;
const {isSafeInteger} = Number;
const keyVersionByte = Buffer.from([0]);
const keySpendType = 0;
const noAnnex = 0;
const outputTypeMask = 0x03;
const scriptSpendType = 2;
const sha256 = preimage => createHash('sha256').update(preimage).digest();
const sigHashNone = 2;
const sigHashSingle = 3;
const sighashTag = 'f40a48df4b2a70c8b4924bf2654661ed3d95fd66a313eb87237597c628e4a031';
const sizeOf = script => hexAsBuffer(encodeSize({number: script.length}).encoded);
const valueLength = 8;

/** Calculate the v1 transaction hash to sign

  Spends are the previous outputs being spent, in transaction input order

  A spend is expected for every input, including with SIGHASH_ANYONECANPAY

  A leaf is only expected when signing for a script path spend

  Leaf scripts that use OP_CODESEPARATOR are not supported

  {
    [annex]: <Annex With Leading Annex Byte Hex String>
    [leaf]: {
      script: <Spending Leaf Script Hex String>
      [version]: <Spending Leaf Script Version Number>
    }
    [sighash]: <Signature Hash Type Number>
    spends: [{
      script: <Spending Output Script Hex String>
      tokens: <Spending Output Tokens Number>
    }]
    transaction: <Raw Transaction Hex String>
    vin: <Signing Transaction Input Index Number>
  }

  @throws
  <Error>

  @returns
  {
    hash: <Hash to Sign Hex String>
  }
*/
module.exports = ({annex, leaf, sighash, spends, transaction, vin} = {}) => {
  if (!!annex && (!isString(annex) || !isHex(annex))) {
    throw new Error('ExpectedAnnexHexStringToCalculateV1HashToSign');
  }

  const annexData = hexAsBuffer(annex || String());

  // An annex is identified in the witness stack by its leading annex byte
  if (!!annex && annexData.readUInt8() !== annexByte) {
    throw new Error('ExpectedLeadingAnnexByteToCalculateV1HashToSign');
  }

  if (!!leaf && (!isString(leaf.script) || !isHex(leaf.script))) {
    throw new Error('ExpectedLeafScriptHexStringToCalculateV1HashToSign');
  }

  if (!!sighash && !hashTypes.includes(sighash)) {
    throw new Error('ExpectedValidSignatureHashTypeToCalculateV1HashToSign');
  }

  if (!isArray(spends)) {
    throw new Error('ExpectedArrayOfSpendsToCalculateV1HashToSign');
  }

  if (!isString(transaction) || !isHex(transaction)) {
    throw new Error('ExpectedTransactionHexStringToCalculateV1HashToSign');
  }

  if (!isInteger(vin)) {
    throw new Error('ExpectedInputIndexNumberToCalculateV1HashToSign');
  }

  const decoded = decodeTransaction({transaction});

  // Check the count first so an oversized spends array is never walked
  if (spends.length !== decoded.inputs.length) {
    throw new Error('ExpectedSpendForEachInputToCalculateV1HashToSign');
  }

  // Reading by input index sees missing sparse array entries as undefined
  const entries = decoded.inputs.map((input, i) => spends[i]);

  if (!entries.every(n => !!n && isString(n.script) && isHex(n.script))) {
    throw new Error('ExpectedSpendScriptHexStringsToCalculateV1HashToSign');
  }

  if (!entries.every(n => !!n && isTokens(n.tokens))) {
    throw new Error('ExpectedSpendTokensNumbersToCalculateV1HashToSign');
  }

  if (!decoded.inputs[vin]) {
    throw new Error('ExpectedInputAtIndexToCalculateV1HashToSign');
  }

  const hashType = sighash || defaultHashType;
  const index = alloc(indexLength);

  const outputType = hashType & outputTypeMask;

  // Signing for a single output requires an output at the input index
  if (outputType === sigHashSingle && !decoded.outputs[vin]) {
    throw new Error('ExpectedMatchingOutputToCalculateSingleV1HashToSign');
  }

  index.writeUInt32LE(vin);

  const input = decoded.inputs[vin];
  const isAnyOnePays = !!(hashType & anyOnePaysFlag);

  // The hash commits to the spent outputs as scripts and little endian values
  const spending = entries.map(output => {
    const value = alloc(valueLength);

    value.writeBigUInt64LE(BigInt(output.tokens));

    return {value, script: hexAsBuffer(output.script)};
  });

  const spend = spending[vin];

  // Elements to hash over
  const elements = [
    hexAsBuffer(sighashTag),
    hexAsBuffer(sighashTag),
    epochByte,
    from([hashType]),
    decoded.version,
    decoded.locktime,
  ];

  // Commit to all outpoints, values, scripts, sequences unless one pays
  if (!isAnyOnePays) {
    const outpoints = decoded.inputs.map(({outpoint}) => outpoint);
    const scripts = spending.map(({script}) => concat([
      sizeOf(script),
      script,
    ]));
    const sequences = decoded.inputs.map(({sequence}) => sequence);
    const values = spending.map(({value}) => value);

    elements.push(sha256(concat(outpoints)));
    elements.push(sha256(concat(values)));
    elements.push(sha256(concat(scripts)));
    elements.push(sha256(concat(sequences)));
  }

  // Commit to all of the outputs unless signing for none or a single one
  if (outputType !== sigHashNone && outputType !== sigHashSingle) {
    const outputs = decoded.outputs.map(({script, value}) => concat([
      value,
      sizeOf(script),
      script,
    ]));

    elements.push(sha256(concat(outputs)));
  }

  // The extension type marks the spend as either key path or script path
  const extensionType = !leaf ? keySpendType : scriptSpendType;

  elements.push(from([extensionType + (!annex ? noAnnex : annexPresentFlag)]));

  // Commit to the signing input details directly when anyone can pay
  if (isAnyOnePays) {
    elements.push(input.outpoint);
    elements.push(spend.value);
    elements.push(sizeOf(spend.script));
    elements.push(spend.script);
    elements.push(input.sequence);
  } else {
    elements.push(index);
  }

  if (!!annex) {
    elements.push(sha256(concat([sizeOf(annexData), annexData])));
  }

  // Commit to the matching output when signing for a single output
  if (outputType === sigHashSingle) {
    const output = decoded.outputs[vin];

    elements.push(sha256(concat([
      output.value,
      sizeOf(output.script),
      output.script,
    ])));
  }

  // Commit to the leaf script when signing for a script path spend
  if (!!leaf) {
    const {hash} = leafHash({script: leaf.script, version: leaf.version});

    elements.push(hexAsBuffer(hash));
    elements.push(keyVersionByte);
    elements.push(codeSeparatorPosition);
  }

  return {hash: bufferAsHex(sha256(concat(elements)))};
};
