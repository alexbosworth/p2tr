const {deepEqual} = require('node:assert').strict;
const test = require('node:test');

const findPath = require('./../../scripts/find_path');

const tests = [
  {
    args: {
      hash: '02',
      tree: {hash: '01', left: {hash: '02'}, right: {hash: '03'}},
    },
    description: 'Find a path to a hash on the left of the tree',
    expected: ['03'],
  },
  {
    args: {
      hash: '03',
      tree: {hash: '01', left: {hash: '02'}, right: {hash: '03'}},
    },
    description: 'Find a path to a hash on the right of the tree',
    expected: ['02'],
  },
  {
    args: {
      hash: '04',
      tree: {
        hash: '01',
        left: {hash: '02', left: {hash: '04'}, right: {hash: '05'}},
        right: {hash: '03'},
      },
    },
    description: 'Find a path to a hash deeper in the tree',
    expected: ['03', '05'],
  },
  {
    args: {
      hash: '06',
      tree: {hash: '01', left: {hash: '02'}, right: {hash: '03'}},
    },
    description: 'Find no path to a hash that is not in the tree',
    expected: [],
  },
  {
    args: {hash: '02', tree: {hash: '01', left: {hash: '02'}}},
    description: 'Find a path to a hash that has no sibling',
    expected: [],
  },
  {
    args: {
      hash: '04',
      tree: {
        hash: '01',
        left: {hash: '02', left: {hash: '04'}, right: {hash: '05'}},
      },
    },
    description: 'Find a path to a deep hash under a node with no sibling',
    expected: ['05'],
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    const res = findPath(args);

    deepEqual(res, expected, 'Got expected result');

    return end();
  });
});
