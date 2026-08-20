const flagByte = 1;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const lockTimeLength = 4;
const markerByte = 0;
const markerFor16Bit = 253;
const markerFor32Bit = 254;
const markerLength = 1;
const outpointLength = 36;
const sequenceLength = 4;
const uint16Length = 2;
const uint32Length = 4;
const valueLength = 8;
const versionLength = 4;

/** Decode elements of a raw transaction

  {
    transaction: <Raw Transaction Hex String>
  }

  @returns
  {
    inputs: [{
      outpoint: <Transaction Id and Output Index Buffer Object>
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
    const bytes = tx.subarray(offset, offset + byteLength);

    offset += byteLength;

    return bytes;
  };

  const readSize = () => {
    const size = read(markerLength).readUInt8();

    switch (size) {
    case markerFor16Bit:
      return read(uint16Length).readUInt16LE();

    case markerFor32Bit:
      return read(uint32Length).readUInt32LE();

    default:
      return size;
    }
  };

  const version = read(versionLength);

  const hasWitnessMarker = tx.readUInt8(offset) === markerByte;

  // Segregated witness transactions mark their inputs with a flag
  if (hasWitnessMarker) {
    offset += markerLength + flagByte;
  }

  const inputs = [...Array(readSize())].map(() => ({
    outpoint: read(outpointLength),
    script: read(readSize()),
    sequence: read(sequenceLength),
  }));

  const outputs = [...Array(readSize())].map(() => ({
    value: read(valueLength),
    script: read(readSize()),
  }));

  // Witness stacks appear after outputs but are not part of the sig hash
  if (hasWitnessMarker) {
    inputs.forEach(() => [...Array(readSize())].forEach(() => {
      return read(readSize());
    }));
  }

  return {inputs, outputs, version, locktime: read(lockTimeLength)};
};
