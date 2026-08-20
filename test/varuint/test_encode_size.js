const {deepEqual} = require('node:assert').strict;
const test = require('node:test');

const {encodeSize} = require('./../../varuint');

const tests = [
  {
    args: {number: 0},
    description: 'Encode a zero size',
    expected: {encoded: '00'},
  },
  {
    args: {number: 252},
    description: 'Encode the largest single byte size',
    expected: {encoded: 'fc'},
  },
  {
    args: {number: 253},
    description: 'Encode the smallest 16 bit size',
    expected: {encoded: 'fdfd00'},
  },
  {
    args: {number: 65535},
    description: 'Encode the largest 16 bit size',
    expected: {encoded: 'fdffff'},
  },
  {
    args: {number: 65536},
    description: 'Encode the smallest 32 bit size',
    expected: {encoded: 'fe00000100'},
  },
  {
    args: {number: 4294967295},
    description: 'Encode the largest 32 bit size',
    expected: {encoded: 'feffffffff'},
  },
  {
    args: {number: 4294967296},
    description: 'Encode a 64 bit size',
    expected: {encoded: 'ff0000000001000000'},
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    const res = encodeSize(args);

    deepEqual(res, expected, 'Got expected result');

    return end();
  });
});
