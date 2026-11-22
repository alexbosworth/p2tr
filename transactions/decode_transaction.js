const flagByte = 1;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const lockTimeLength = 4;
const markerByte = 0;
const markerFor16Bit = 253;
const markerFor32Bit = 254;
const markerFor64Bit = 255;
const markerLength = 1;
const max16Bit = 65535;
const max32Bit = 4294967295;
const minInputLength = 41;
const minOutputLength = 9;
const minWitnessElementLength = 1;
const outpointLength = 36;
const sequenceLength = 4;
const uint16Length = 2;
const uint32Length = 4;
const uint64Length = 8;
const valueLength = 8;
const versionLength = 4;

/** Decode elements of a raw transaction

  {
    transaction: <Raw Transaction Hex String>
  }

  @throws
  <Error>

  @returns
  {
    inputs: [{
      outpoint: <Transaction Id and Output Index Buffer Object>
      script: <Input Script Buffer Object>
      sequence: <Sequence Number Buffer Object>
    }]
    locktime: <Transaction Locktime Buffer Object>
    outputs: [{
      script: <Output Script Buffer Object>
      value: <Output Value Buffer Object>
    }]
    version: <Transaction Version Buffer Object>
  }
*/
module.exports = ({transaction}) => {
  const tx = hexAsBuffer(transaction);

  let offset = 0;

  const read = byteLength => {
    // Reading past the end would silently return fewer bytes than expected
    if (offset + byteLength > tx.length) {
      throw new Error('ExpectedCompleteTransactionToDecodeTransaction');
    }

    const bytes = tx.subarray(offset, offset + byteLength);

    offset += byteLength;

    return bytes;
  };

  const readSize = () => {
    const marker = read(markerLength).readUInt8();

    // Sizes below the markers are encoded directly
    if (marker < markerFor16Bit) {
      return marker;
    }

    // Larger sizes must use the shortest encoding that can hold them
    const [size, minimum] = (() => {
      switch (marker) {
      case markerFor16Bit:
        return [read(uint16Length).readUInt16LE(), markerFor16Bit];

      case markerFor32Bit:
        return [read(uint32Length).readUInt32LE(), max16Bit + 1];

      default:
        return [Number(read(uint64Length).readBigUInt64LE()), max32Bit + 1];
      }
    })();

    if (size < minimum) {
      throw new Error('ExpectedMinimallyEncodedSizeToDecodeTransaction');
    }

    return size;
  };

  const readCount = minLength => {
    const count = readSize();

    // A count cannot exceed what the remaining bytes are able to encode
    if (count * minLength > tx.length - offset) {
      throw new Error('ExpectedCompleteTransactionToDecodeTransaction');
    }

    return count;
  };

  const version = read(versionLength);

  const [marker, flag] = tx.subarray(offset);

  const hasWitnessMarker = marker === markerByte;

  // Segregated witness transactions mark their inputs with a flag
  if (hasWitnessMarker && flag !== flagByte) {
    throw new Error('ExpectedWitnessFlagByteToDecodeTransaction');
  }

  if (hasWitnessMarker) {
    offset += markerLength + flagByte;
  }

  const inputs = [...Array(readCount(minInputLength))].map(() => ({
    outpoint: read(outpointLength),
    script: read(readSize()),
    sequence: read(sequenceLength),
  }));

  const outputs = [...Array(readCount(minOutputLength))].map(() => ({
    value: read(valueLength),
    script: read(readSize()),
  }));

  // Witness stacks appear after outputs but are not part of the sig hash
  if (hasWitnessMarker) {
    inputs.forEach(() => {
      const elements = [...Array(readCount(minWitnessElementLength))];

      return elements.forEach(() => read(readSize()));
    });
  }

  const locktime = read(lockTimeLength);

  // The lock time is the final element of a transaction
  if (offset !== tx.length) {
    throw new Error('ExpectedNoTrailingBytesToDecodeTransaction');
  }

  return {inputs, locktime, outputs, version};
};
