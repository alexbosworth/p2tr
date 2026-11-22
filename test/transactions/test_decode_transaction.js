const {deepEqual} = require('node:assert').strict;
const test = require('node:test');
const {throws} = require('node:assert').strict;

const decodeTransaction = require('./../../transactions/decode_transaction');

const bufferAsHex = buffer => buffer.toString('hex');

const foundationTx = {
  inputs: [
    {
      outpoint: '111111111111111111111111111111111111111111111111111111111111111100000000',
      script: '',
      sequence: 'ffffffff',
    },
  ],
  locktime: '00000000',
  outputs: [{script: '51', value: '0100000000000000'}],
  version: '01000000',
};

const input = '11'.repeat(32) + '0000000000ffffffff';
const largeScript = 'ab'.repeat(300);
const veryLargeScript = '00'.repeat(70000);

const tests = [
  {
    args: {
      transaction: '010000000111111111111111111111111111111111111111111111111111111111111111110000000000ffffffff010100000000000000015100000000',
    },
    description: 'Decode a legacy transaction',
    expected: foundationTx,
  },
  {
    args: {
      transaction: '0100000000010111111111111111111111111111111111111111111111111111111111111111110000000000ffffffff01010000000000000001510201aa016100000000',
    },
    description: 'Decode a segregated witness transaction',
    expected: foundationTx,
  },
  {
    args: {
      transaction: '010000000122222222222222222222222222222222222222222222222222222222222222220100000000feffffff010200000000000000fd2c01' + largeScript + '01000000',
    },
    description: 'Decode a transaction with a two byte script size',
    expected: {
      inputs: [
        {
          outpoint: '222222222222222222222222222222222222222222222222222222222222222201000000',
          script: '',
          sequence: 'feffffff',
        },
      ],
      locktime: '01000000',
      outputs: [{script: largeScript, value: '0200000000000000'}],
      version: '01000000',
    },
  },
  {
    args: {
      transaction: '010000000122222222222222222222222222222222222222222222222222222222222222220100000000feffffff010200000000000000fe70110100' + veryLargeScript + '01000000',
    },
    description: 'Decode a transaction with a four byte script size',
    expected: {
      inputs: [
        {
          outpoint: '222222222222222222222222222222222222222222222222222222222222222201000000',
          script: '',
          sequence: 'feffffff',
        },
      ],
      locktime: '01000000',
      outputs: [{script: veryLargeScript, value: '0200000000000000'}],
      version: '01000000',
    },
  },
  {
    args: {
      transaction: '01000000' + '01' + input + '01' + '0100000000000000' + '0151',
    },
    description: 'A transaction is expected to end with a lock time',
    error: 'ExpectedCompleteTransactionToDecodeTransaction',
  },
  {
    args: {
      transaction: '01000000' + '01' + input + '01' + '0100000000000000' + '0151' + '00000000' + '00',
    },
    description: 'A transaction is expected to have no trailing bytes',
    error: 'ExpectedNoTrailingBytesToDecodeTransaction',
  },
  {
    args: {
      transaction: '01000000' + '0002' + '01' + input + '01' + '0100000000000000' + '0151' + '00' + '00000000',
    },
    description: 'A witness marker is expected to be followed by the witness flag',
    error: 'ExpectedWitnessFlagByteToDecodeTransaction',
  },
  {
    args: {
      transaction: '01000000' + 'feffffffff',
    },
    description: 'An input count is expected to fit in the transaction',
    error: 'ExpectedCompleteTransactionToDecodeTransaction',
  },
  {
    args: {
      transaction: '01000000' + '01' + input + 'ffffffffffffffffffff',
    },
    description: 'An output count is expected to fit in the transaction',
    error: 'ExpectedCompleteTransactionToDecodeTransaction',
  },
  {
    args: {
      transaction: '01000000' + '0001' + '01' + input + '01' + '0100000000000000' + '0151' + 'fe00c2eb0b',
    },
    description: 'A witness count is expected to fit in the transaction',
    error: 'ExpectedCompleteTransactionToDecodeTransaction',
  },
  {
    args: {
      transaction: '01000000' + 'fd0100' + input + '01' + '0100000000000000' + '0151' + '00000000',
    },
    description: 'A two byte size is expected to be minimally encoded',
    error: 'ExpectedMinimallyEncodedSizeToDecodeTransaction',
  },
  {
    args: {
      transaction: '01000000' + 'fe01000000' + input + '01' + '0100000000000000' + '0151' + '00000000',
    },
    description: 'A four byte size is expected to be minimally encoded',
    error: 'ExpectedMinimallyEncodedSizeToDecodeTransaction',
  },
  {
    args: {
      transaction: '01000000' + 'ff0100000000000000' + input + '01' + '0100000000000000' + '0151' + '00000000',
    },
    description: 'An eight byte size is expected to be minimally encoded',
    error: 'ExpectedMinimallyEncodedSizeToDecodeTransaction',
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    if (!!error) {
      throws(() => decodeTransaction(args), new Error(error), 'Got error');

      return end();
    }

    const res = decodeTransaction(args);

    const decoded = {
      inputs: res.inputs.map(input => ({
        outpoint: bufferAsHex(input.outpoint),
        script: bufferAsHex(input.script),
        sequence: bufferAsHex(input.sequence),
      })),
      locktime: bufferAsHex(res.locktime),
      outputs: res.outputs.map(output => ({
        script: bufferAsHex(output.script),
        value: bufferAsHex(output.value),
      })),
      version: bufferAsHex(res.version),
    };

    deepEqual(decoded, expected, 'Got expected result');

    return end();
  });
});
