const {deepEqual} = require('node:assert').strict;
const test = require('node:test');

const lengthForSize = require('./../../varuint/length_for_size');

const tests = [
  {
    args: {number: 0},
    description: 'A zero size takes a single byte',
    expected: {count: 1},
  },
  {
    args: {number: 252},
    description: 'The largest single byte size takes a single byte',
    expected: {count: 1},
  },
  {
    args: {number: 253},
    description: 'The smallest 16 bit size takes a marker and two bytes',
    expected: {count: 3},
  },
  {
    args: {number: 65535},
    description: 'The largest 16 bit size takes a marker and two bytes',
    expected: {count: 3},
  },
  {
    args: {number: 65536},
    description: 'The smallest 32 bit size takes a marker and four bytes',
    expected: {count: 5},
  },
  {
    args: {number: 4294967295},
    description: 'The largest 32 bit size takes a marker and four bytes',
    expected: {count: 5},
  },
  {
    args: {number: 4294967296},
    description: 'A 64 bit size takes a marker and eight bytes',
    expected: {count: 9},
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    const res = lengthForSize(args);

    deepEqual(res, expected, 'Got expected result');

    return end();
  });
});
