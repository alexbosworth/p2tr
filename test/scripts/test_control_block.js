const {deepEqual} = require('node:assert').strict;
const test = require('node:test');
const {throws} = require('node:assert').strict;

const {controlBlock} = require('./../../');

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

const tests = [
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      internal_key: 'ee4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf3786592',
      leaf_script: '20387671353e273264c495656e27e39ba899ea8fee3bb69fb2a680e22093447d48ac',
      script_branches: [
        {
          script: '20387671353e273264c495656e27e39ba899ea8fee3bb69fb2a680e22093447d48ac',
        },
        {
          script: '06424950333431',
          version: 250,
        },
      ],
    },
    description: 'Derive control block for left and right scripts',
    expected: {
      block: 'c0ee4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf3786592f224a923cd0021ab202ab139cc56802ddb92dcfc172b9212261a539df79a112a',
    },
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      internal_key: 'ee4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf3786592',
      leaf_script: '06424950333431',
      leaf_version: 250,
      script_branches: [
        {
          script: '20387671353e273264c495656e27e39ba899ea8fee3bb69fb2a680e22093447d48ac',
        },
        {
          script: '06424950333431',
          version: 250,
        },
      ],
    },
    description: 'Derive control block for left and right scripts',
    expected: {
      block: 'faee4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf37865928ad69ec7cf41c2a4001fd1f738bf1e505ce2277acdcaa63fe4765192497f47a7',
    },
  },
  {
    args: {
      external_key: '03147c9c57132f6e7ecddba9800bb0c4449251c92a1e60371ee77557b6620f3ea3',
      internal_key: '187791b6f712a8ea41c8ecdd0ee77fab3e85263b37e1ec18a3651926b3a6cf27',
      leaf_script: '20d85a959b0290bf19bb89ed43c916be835475d013da4b362117393e25a48229b8ac',
      script_branches: [
        {
          script: '20d85a959b0290bf19bb89ed43c916be835475d013da4b362117393e25a48229b8ac',
        },
      ],
    },
    description: 'Derive control block for single script',
    expected: {
      block: 'c1187791b6f712a8ea41c8ecdd0ee77fab3e85263b37e1ec18a3651926b3a6cf27',
    },
  },
  {
    args: {
      external_key: '0291b64d5324723a985170e4dc5a0f84c041804f2cd12660fa5dec09fc21783605',
      internal_key: 'e0dfe2300b0dd746a3f8674dfd4525623639042569d829c7f0eed9602d263e6f',
      leaf_script: '2072ea6adcf1d371dea8fba1035a09f3d24ed5a059799bae114084130ee5898e69ac',
      script_branches: [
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
    description: 'Derive control block for high level script',
    expected: {
      block: 'c0e0dfe2300b0dd746a3f8674dfd4525623639042569d829c7f0eed9602d263e6fffe578e9ea769027e4f5a3de40732f75a88a6353a09d767ddeb66accef85e553',
    },
  },
  {
    args: {
      external_key: '0291b64d5324723a985170e4dc5a0f84c041804f2cd12660fa5dec09fc21783605',
      internal_key: 'e0dfe2300b0dd746a3f8674dfd4525623639042569d829c7f0eed9602d263e6f',
      leaf_script: '202352d137f2f3ab38d1eaa976758873377fa5ebb817372c71e2c542313d4abda8ac',
      script_branches: [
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
    description: 'Derive control block for second level script left',
    expected: {
      block: 'c0e0dfe2300b0dd746a3f8674dfd4525623639042569d829c7f0eed9602d263e6f9e31407bffa15fefbf5090b149d53959ecdf3f62b1246780238c24501d5ceaf62645a02e0aac1fe69d69755733a9b7621b694bb5b5cde2bbfc94066ed62b9817',
    },
  },
  {
    args: {
      external_key: '0291b64d5324723a985170e4dc5a0f84c041804f2cd12660fa5dec09fc21783605',
      internal_key: 'e0dfe2300b0dd746a3f8674dfd4525623639042569d829c7f0eed9602d263e6f',
      leaf_script: '2072ea6adcf1d371dea8fba1035a09f3d24ed5a059799bae114084130ee5898e69ac',
      script_branches: [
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
    description: 'Derive control block for second level right script',
    expected: {
      block: 'c0e0dfe2300b0dd746a3f8674dfd4525623639042569d829c7f0eed9602d263e6fffe578e9ea769027e4f5a3de40732f75a88a6353a09d767ddeb66accef85e553',
    },
  },
  {
    args: {
      external_key: '03c820dc57ee8b85eb7399347e1d834f42147b6edbb1e27ff50688df38f2dd9e83',
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'Derive control block with the default internal key',
    expected: {
      block: 'c150929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0c276fef1386890619b80e10a4a328572d97493add269df1a15a7f89f8ae8ec09',
    },
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}, {script: '53'}],
    },
    description: 'A maximum of two branches are expected in a tree level',
    error: 'ExpectedMaximumOfTwoBranchesToDeriveScriptTree',
  },
  {
    args: {
      external_key: '02710b7853ae59308cb2079b8c3ab162cf975afcc0a3b1c9e89b6238ec15d7d1af',
      internal_key: '02ee4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf3786592',
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'Derive control block with a compressed internal key',
    expected: {
      block: 'c0ee4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf3786592c276fef1386890619b80e10a4a328572d97493add269df1a15a7f89f8ae8ec09',
    },
  },
  {
    args: {
      external_key: '712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'An external key with a parity byte is expected',
    error: 'ExpectedCompressedExternalKeyToAssembleControlBlock',
  },
  {
    args: {
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'An external key is expected',
    error: 'ExpectedCompressedExternalKeyToAssembleControlBlock',
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      internal_key: '4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf3786592',
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'An internal public key hex string is expected',
    error: 'ExpectedInternalKeyHexStringToAssembleControlBlock',
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '53',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'The leaf script is expected to be in the script branches',
    error: 'ExpectedLeafScriptInBranchesToAssembleControlBlock',
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_version: 193,
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'An even leaf version is expected',
    error: 'ExpectedEvenLeafVersionNumberToCalculateLeafHash',
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '51',
      script_branches: {script: '51'},
    },
    description: 'Script branches are expected to be an array',
    error: 'ExpectedArrayOfBranchesToDeriveScriptTree',
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '51',
      script_branches: [{script: '51'}, []],
    },
    description: 'Tree levels are expected to have script branches',
    error: 'ExpectedBranchesInTreeLevelToDeriveScriptTree',
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '51',
      script_branches: nested(129),
    },
    description: 'Script branches cannot be deeper than the maximum depth',
    error: 'ExpectedTreeDepthWithinLimitToDeriveScriptTree',
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '51',
      script_branches: [selfCycle, {script: '51'}],
    },
    description: 'Script branches are expected to be acyclic',
    error: 'ExpectedAcyclicBranchesToDeriveScriptTree',
  },
  {
    args: {
      external_key: '0206dfe82dcc1695accba94516f017f03147b0411b0bfd351976317aee8ada46de',
      leaf_script: '51',
      leaf_version: 0,
      script_branches: [{script: '51', version: 0}, {script: '52'}],
    },
    description: 'Derive control block for an explicit leaf version zero',
    expected: {
      block: '0050929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0c276fef1386890619b80e10a4a328572d97493add269df1a15a7f89f8ae8ec09',
    },
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '51',
      leaf_version: 80,
      script_branches: [{script: '51', version: 80}, {script: '52'}],
    },
    description: 'A leaf version equal to the annex tag is not expected',
    error: 'ExpectedNonAnnexLeafVersionToCalculateLeafHash',
  },
  {
    args: {
      external_key: '02c820dc57ee8b85eb7399347e1d834f42147b6edbb1e27ff50688df38f2dd9e83',
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'The external key parity is expected to match the tree',
    error: 'ExpectedExternalKeyForTreeToAssembleControlBlock',
  },
  {
    args: {
      external_key: '02712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'The external key is expected to be the tree output key',
    error: 'ExpectedExternalKeyForTreeToAssembleControlBlock',
  },
  {
    args: {
      external_key: '03c820dc57ee8b85eb7399347e1d834f42147b6edbb1e27ff50688df38f2dd9e83',
      internal_key: '0000000000000000000000000000000000000000000000000000000000000005',
      leaf_script: '51',
      script_branches: [{script: '51'}, {script: '52'}],
    },
    description: 'An internal key that is a point on the curve is expected',
    error: 'ExpectedValidPublicKeyToCalculateTweakHash',
  },
  {
    args: {
      external_key: '02086c8afdca5625d9f1eb7b454ed07572b29242c0ccb3d64419e0a21fc4f33ea3',
      leaf_script: '52',
      script_branches: shared(2),
    },
    description: 'Derive control block for a script in shared branches',
    expected: {
      block: 'c050929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0a85b2107f791b26a84e7586c28cec7cb61202ed3d01944d832500f363782d6756496f0779f38b871013be71ee7dcce8fcdcc02afc4c688acb159fc5de2fba55e8c7d9401759801962c521d46eaabb33e4b69f3af9a21bd185983d3046bd76eb4',
    },
  },
  {
    args: {
      external_key: '03f52e2708838bc5a14692f214b3641e2bd6c2b649cbf7ee211620bee60528e85d',
      leaf_script: '53',
      script_branches: shared(16),
    },
    description: 'The leaf script is expected to be in shared branches',
    error: 'ExpectedLeafScriptInBranchesToAssembleControlBlock',
  },
  {
    description: 'Arguments are expected',
    error: 'ExpectedCompressedExternalKeyToAssembleControlBlock',
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    if (!!error) {
      throws(() => controlBlock(args), new Error(error), 'Got expected err');
    } else {
      deepEqual(controlBlock(args), expected, 'Got expected result');
    }

    return end();
  });
});
