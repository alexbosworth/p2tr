const {deepEqual} = require('node:assert').strict;
const {equal} = require('node:assert').strict;
const test = require('node:test');
const {throws} = require('node:assert').strict;

const {hashForTree} = require('./../../');

// Nest a script below a number of tree levels
const nested = depth => [...Array(depth)].reduce(branch => {
  return [branch, {script: '52'}];
},
{script: '51'});

// Single element arrays that contain themselves
const selfCycle = [];
const pairCycle = [[]];

selfCycle.push(selfCycle);
pairCycle[0].push(pairCycle);

// Reference the same branch on both sides of a number of tree levels
const shared = depth => [...Array(depth)].reduce(branch => {
  return [branch, branch];
},
[{script: '51'}, {script: '52'}]);

// A branch that is at the maximum depth when a level below the root
const deep = nested(127);

const tests = [
  {
    args: {
      branches: [{
        script: '20d85a959b0290bf19bb89ed43c916be835475d013da4b362117393e25a48229b8ac',
      }]
    },
    description: 'Derive tree hash',
    expected: {
      hash: '5b75adecf53548f3ec6ad7d78383bf84cc57b55a3127c72b9a2481752dd88b21',
    },
  },
  {
    args: {
      branches: [
        {
          script: '20387671353e273264c495656e27e39ba899ea8fee3bb69fb2a680e22093447d48ac',
        },
        {
          script: '06424950333431',
          version: 250,
        },
      ],
    },
    description: 'Derive tree hash for two scripts',
    expected: {
      hash: '6c2dc106ab816b73f9d07e3cd1ef2c8c1256f519748e0813e4edd2405d277bef',
    },
  },
  {
    args: {
      branches: [
        {
          script: '2072ea6adcf1d371dea8fba1035a09f3d24ed5a059799bae114084130ee5898e69ac',
        },
        [
          {
            script: '202352d137f2f3ab38d1eaa976758873377fa5ebb817372c71e2c542313d4abda8ac',
          },
          {
            script: '207337c0dd4253cb86f2c43a2351aadd82cccb12a172cd120452b9bb8324f2186aac',
          },
        ],
      ],
    },
    description: 'Derive tree hash for three scripts',
    expected: {
      hash: 'ccbd66c6f7e8fdab47b3a486f59d28262be857f30d4773f2d5ea47f7761ce0e2',
    },
  },
  {
    args: {
      branches: [
        {
          script: '2071981521ad9fc9036687364118fb6ccd2035b96a423c59c5430e98310a11abe2ac',
        },
        [
          {
            script: '20d5094d2dbe9b76e2c245a2b89b6006888952e2faa6a149ae318d69e520617748ac',
          },
          {
            script: '20c440b462ad48c7a77f94cd4532d8f2119dcebbd7c9764557e62726419b08ad4cac',
          },
        ],
      ],
    },
    description: 'Derive another hash for three scripts',
    expected: {
      hash: '2f6b2c5397b6d68ca18e09a3f05161668ffe93a988582d55c6f07bd5b3329def',
    },
  },
  {
    args: {branches: [{script: '51'}, {script: '52'}, {script: '53'}]},
    description: 'A maximum of two branches are expected in a tree level',
    error: 'ExpectedMaximumOfTwoBranchesToDeriveScriptTree',
  },
  {
    args: {
      branches: [[[{
        script: '20d85a959b0290bf19bb89ed43c916be835475d013da4b362117393e25a48229b8ac',
      }]]],
    },
    description: 'Derive tree hash for a script wrapped in single arrays',
    expected: {
      hash: '5b75adecf53548f3ec6ad7d78383bf84cc57b55a3127c72b9a2481752dd88b21',
    },
  },
  {
    args: {branches: {script: '51'}},
    description: 'An array of branches is expected',
    error: 'ExpectedArrayOfBranchesToDeriveScriptTree',
  },
  {
    args: {branches: [{script: '51'}, []]},
    description: 'Tree levels are expected to have branches',
    error: 'ExpectedBranchesInTreeLevelToDeriveScriptTree',
  },
  {
    args: {branches: [{script: '51'}, undefined]},
    description: 'Branches are expected to be scripts',
    error: 'ExpectedScriptHexStringToCalculateLeafHash',
  },
  {
    args: {branches: nested(128)},
    description: 'A tree can be as deep as the maximum depth',
  },
  {
    args: {branches: nested(129)},
    description: 'A tree cannot be deeper than the maximum depth',
    error: 'ExpectedTreeDepthWithinLimitToDeriveScriptTree',
  },
  {
    args: {branches: [selfCycle, {script: '51'}]},
    description: 'A branch that contains itself is not expected',
    error: 'ExpectedAcyclicBranchesToDeriveScriptTree',
  },
  {
    args: {branches: [pairCycle, {script: '51'}]},
    description: 'Branches that contain each other are not expected',
    error: 'ExpectedAcyclicBranchesToDeriveScriptTree',
  },
  {
    args: {branches: shared(16)},
    description: 'Derive the hash of a tree of shared branches',
    expected: {
      hash: '07d239bf3f5157b9a283bf0de6b11484b65b1e977e6b231536a2635f0dd2a2ed',
    },
  },
  {
    args: {branches: [deep, [deep, {script: '53'}]]},
    description: 'A shared branch cannot go deeper than the maximum depth',
    error: 'ExpectedTreeDepthWithinLimitToDeriveScriptTree',
  },
  {
    description: 'Arguments are expected',
    error: 'ExpectedArrayOfBranchesToDeriveScriptTree',
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    if (!!error) {
      throws(() => hashForTree(args), new Error(error), 'Got expected err');
    } else if (!expected) {
      hashForTree(args);
    } else {
      deepEqual(hashForTree(args), expected, 'Got expected result');
    }

    return end();
  });
});

test('Shared branches are only derived a single time', (t, end) => {
  // Count the script reads of a leaf at the bottom of a number of levels
  const readsFor = depth => {
    const reads = [];

    const leaf = {
      get script() {
        reads.push(depth);

        return '51';
      },
    };

    const pair = [leaf, {script: '52'}];

    hashForTree({
      branches: [...Array(depth)].reduce(branch => [branch, branch], pair),
    });

    return reads.length;
  };

  // A leaf in shared branches is read as many times as when it is unshared
  equal(readsFor(16), readsFor(0), 'Got a single derivation of the leaf');

  return end();
});
