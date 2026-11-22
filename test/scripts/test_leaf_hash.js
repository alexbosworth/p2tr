const {deepEqual} = require('node:assert').strict;
const test = require('node:test');
const {throws} = require('node:assert').strict;

const {leafHash} = require('./../../');

const tests = [
  {
    args: {
      script: '20d85a959b0290bf19bb89ed43c916be835475d013da4b362117393e25a48229b8ac',
    },
    description: 'Derive leaf hash',
    expected: {
      hash: '5b75adecf53548f3ec6ad7d78383bf84cc57b55a3127c72b9a2481752dd88b21',
    },
  },
  {
    args: {script: '51 ac'},
    description: 'A script hex string is expected',
    error: 'ExpectedScriptHexStringToCalculateLeafHash',
  },
  {
    args: undefined,
    description: 'Leaf details are expected',
    error: 'ExpectedScriptHexStringToCalculateLeafHash',
  },
  {
    args: {script: '51', version: 193},
    description: 'An even leaf version is expected',
    error: 'ExpectedEvenLeafVersionNumberToCalculateLeafHash',
  },
  {
    args: {script: '51', version: 448},
    description: 'A leaf version that fits in a byte is expected',
    error: 'ExpectedEvenLeafVersionNumberToCalculateLeafHash',
  },
  {
    args: {script: '51', version: 0},
    description: 'An explicit leaf version of zero is used',
    expected: {
      hash: '8fe98416aeedc4ff4bdd55d79dd3e5399c9c2b1d2d2beea8c300c2ba262c5bbc',
    },
  },
  {
    args: {script: '51', version: 80},
    description: 'A leaf version equal to the annex tag is not expected',
    error: 'ExpectedNonAnnexLeafVersionToCalculateLeafHash',
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    if (!!error) {
      throws(() => leafHash(args), new Error(error), 'Got expected err');
    } else {
      deepEqual(leafHash(args), expected, 'Got expected result');
    }

    return end();
  });
});
