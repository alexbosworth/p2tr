const {deepEqual} = require('node:assert').strict;
const {equal} = require('node:assert').strict;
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

test('Shared branches are only searched a single time', (t, end) => {
  // Count the hash reads of a leaf at the bottom of a number of levels
  const readsFor = depth => {
    const reads = [];

    const leaf = {
      get hash() {
        reads.push(depth);

        return '02';
      },
    };

    const pair = {left: leaf, right: {hash: '03'}, hash: '01'};

    const tree = [...Array(depth)].reduce(branch => {
      return {hash: '01', left: branch, right: branch};
    },
    pair);

    deepEqual(findPath({tree, hash: '04'}), [], 'Got no path to the hash');

    return reads.length;
  };

  // A leaf in shared branches is read as many times as when it is unshared
  equal(readsFor(16), readsFor(0), 'Got a single search of the leaf');

  return end();
});
