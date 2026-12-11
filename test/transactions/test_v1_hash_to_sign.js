const {deepEqual} = require('node:assert').strict;
const test = require('node:test');
const {throws} = require('node:assert').strict;

const {v1HashToSign} = require('./../../');

// Transaction and outputs from the BIP 341 wallet test vectors
const transaction = '02000000097de20cbff686da83a54981d2b9bab3586f4ca7e48f57f5b55963115f3b334e9c010000000000000000d7b7cab57b1393ace2d064f4d4a2cb8af6def61273e127517d44759b6dafdd990000000000fffffffff8e1f583384333689228c5d28eac13366be082dc57441760d957275419a418420000000000fffffffff0689180aa63b30cb162a73c6d2a38b7eeda2a83ece74310fda0843ad604853b0100000000feffffffaa5202bdf6d8ccd2ee0f0202afbbb7461d9264a25e5bfd3c5a52ee1239e0ba6c0000000000feffffff956149bdc66faa968eb2be2d2faa29718acbfe3941215893a2a3446d32acd050000000000000000000e664b9773b88c09c32cb70a2a3e4da0ced63b7ba3b22f848531bbb1d5d5f4c94010000000000000000e9aa6b8e6c9de67619e6a3924ae25696bb7b694bb677a632a74ef7eadfd4eabf0000000000ffffffffa778eb6a263dc090464cd125c466b5a99667720b1c110468831d058aa1b82af10100000000ffffffff0200ca9a3b000000001976a91406afd46bcdfd22ef94ac122aa11f241244a37ecc88ac807840cb0000000020ac9a87f5594be208f8532db38cff670c450ed2fea8fcdefcc9a663f78bab962b0065cd1d';

const spends = [
  {
    script: '512053a1f6e454df1aa2776a2814a721372d6258050de330b3c6d10ee8f4e0dda343',
    tokens: 420000000,
  },
  {
    script: '5120147c9c57132f6e7ecddba9800bb0c4449251c92a1e60371ee77557b6620f3ea3',
    tokens: 462000000,
  },
  {
    script: '76a914751e76e8199196d454941c45d1b3a323f1433bd688ac',
    tokens: 294000000,
  },
  {
    script: '5120e4d810fd50586274face62b8a807eb9719cef49c04177cc6b76a9a4251d5450e',
    tokens: 504000000,
  },
  {
    script: '512091b64d5324723a985170e4dc5a0f84c041804f2cd12660fa5dec09fc21783605',
    tokens: 630000000,
  },
  {
    script: '00147dd65592d0ab2fe0d0257d571abf032cd9db93dc',
    tokens: 378000000,
  },
  {
    script: '512075169f4001aa68f15bbed28b218df1d0a62cbbcf1188c6665110c293c907b831',
    tokens: 672000000,
  },
  {
    script: '5120712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5',
    tokens: 546000000,
  },
  {
    script: '512077e30a5522dd9f894c3f8b8bd4c4b2cf82ca7da8a3ea6a239655c39c050ab220',
    tokens: 588000000,
  },
];

const leafScript = '20d85a959b0290bf19bb89ed43c916be835475d013da4b362117393e25a48229b8ac';

// Spends with the first spend swapped out for a different spend
const withFirst = spend => [spend, ...spends.slice(1)];

// Spends with a missing entry for the third input
const sparseSpends = [...spends];

delete sparseSpends[2];

// Spends padded out to the maximum array length with missing entries
const oversizedSpends = [...spends];

oversizedSpends.length = 2 ** 32 - 1;

const tests = [
  {
    args: {spends, transaction, sighash: 3, vin: 0},
    description: 'Derive hash to sign for single sig hash type',
    expected: {
      hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555',
    },
  },
  {
    args: {spends, transaction, sighash: 131, vin: 1},
    description: 'Derive hash to sign for single and anyone can pay',
    expected: {
      hash: '325a644af47e8a5a2591cda0ab0723978537318f10e6a63d4eed783b96a71a4d',
    },
  },
  {
    args: {spends, transaction, sighash: 1, vin: 3},
    description: 'Derive hash to sign for all sig hash type',
    expected: {
      hash: 'bf013ea93474aa67815b1b6cc441d23b64fa310911d991e713cd34c7f5d46669',
    },
  },
  {
    args: {spends, transaction, vin: 4},
    description: 'Derive hash to sign for default sig hash type',
    expected: {
      hash: '4f900a0bae3f1446fd48490c2958b5a023228f01661cda3496a11da502a7f7ef',
    },
  },
  {
    args: {spends, transaction, sighash: 2, vin: 6},
    description: 'Derive hash to sign for none sig hash type',
    expected: {
      hash: '15f25c298eb5cdc7eb1d638dd2d45c97c4c59dcaec6679cfc16ad84f30876b85',
    },
  },
  {
    args: {spends, transaction, sighash: 130, vin: 7},
    description: 'Derive hash to sign for none and anyone can pay',
    expected: {
      hash: 'cd292de50313804dabe4685e83f923d2969577191a3e1d2882220dca88cbeb10',
    },
  },
  {
    args: {spends, transaction, sighash: 129, vin: 8},
    description: 'Derive hash to sign for all and anyone can pay',
    expected: {
      hash: 'cccb739eca6c13a8a89e6e5cd317ffe55669bbda23f2fd37b0f18755e008edd2',
    },
  },
  {
    args: {spends, transaction, leaf: {script: leafScript}, vin: 0},
    description: 'Derive hash to sign for a script path spend',
    expected: {
      hash: '92a27cc807a9aae06bd66cf8405f3a12483ec32d8615f32c448f46a0653fb396',
    },
  },
  {
    args: {
      spends,
      transaction,
      sighash: 1,
      leaf: {script: leafScript},
      vin: 1,
    },
    description: 'Derive hash to sign for a script path spend signing all',
    expected: {
      hash: '4e0728a14a557f68ef59d8b43cd61778a6e80a632b7b145a46fe99a9b563c0be',
    },
  },
  {
    args: {
      spends,
      transaction,
      sighash: 131,
      leaf: {script: leafScript},
      vin: 0,
    },
    description: 'Derive script path hash for single and anyone can pay',
    expected: {
      hash: '4149448ca52976e05105eaf51979e9af3aba3208947dda19f1a31cb8ee22cb38',
    },
  },
  {
    args: {
      spends,
      transaction,
      sighash: 130,
      leaf: {script: leafScript},
      vin: 4,
    },
    description: 'Derive script path hash for none and anyone can pay',
    expected: {
      hash: '787f81c7c6681bf69947de95096c181fca12f095629ae3a69c485ff0ba8ba8ca',
    },
  },
  {
    args: {spends, transaction, annex: '50deadbeef', vin: 0},
    description: 'Derive hash to sign with an annex present',
    expected: {
      hash: '16380cbf1918b6d98b31fa861f9fe412c2c610c0d5757a11db67ab2d57242e2e',
    },
  },
  {
    args: {spends, transaction, annex: '50deadbeef', sighash: 129, vin: 1},
    description: 'Derive hash to sign with an annex and anyone can pay',
    expected: {
      hash: 'f29bc6512adddc1c137c2471c97d0fb37b03bdf810e019fbc9f4410373a9395c',
    },
  },
  {
    args: {
      spends,
      transaction,
      annex: '50deadbeef',
      sighash: 3,
      leaf: {script: leafScript},
      vin: 1,
    },
    description: 'Derive hash to sign with an annex for a script path spend',
    expected: {
      hash: 'c679986ec05cb633d0465870c4b41a3e0452cbb92f3affccbb457d7dd2df76d2',
    },
  },
  {
    args: {spends, transaction, sighash: 3, vin: 3},
    description: 'Signing for a single output requires a matching output',
    error: 'ExpectedMatchingOutputToCalculateSingleV1HashToSign',
  },
  {
    args: {spends, transaction, annex: 'deadbeef', vin: 0},
    description: 'Signing with an annex requires a leading annex byte',
    error: 'ExpectedLeadingAnnexByteToCalculateV1HashToSign',
  },
  {
    args: {spends, transaction, leaf: {}, vin: 0},
    description: 'A leaf script hex string is expected in a leaf',
    error: 'ExpectedLeafScriptHexStringToCalculateV1HashToSign',
  },
  {
    args: {spends, transaction, sighash: 4, vin: 0},
    description: 'A known signature hash type is expected',
    error: 'ExpectedValidSignatureHashTypeToCalculateV1HashToSign',
  },
  {
    args: {transaction, vin: 0},
    description: 'An array of spends is expected',
    error: 'ExpectedArrayOfSpendsToCalculateV1HashToSign',
  },
  {
    args: {transaction, spends: withFirst({tokens: 1}), vin: 0},
    description: 'Spends are expected to have script hex strings',
    error: 'ExpectedSpendScriptHexStringsToCalculateV1HashToSign',
  },
  {
    args: {
      transaction,
      spends: withFirst({script: '51', tokens: 0.1}),
      vin: 0,
    },
    description: 'Spends are expected to have tokens numbers',
    error: 'ExpectedSpendTokensNumbersToCalculateV1HashToSign',
  },
  {
    args: {spends, transaction: 'not hex', vin: 0},
    description: 'A raw transaction hex string is expected',
    error: 'ExpectedTransactionHexStringToCalculateV1HashToSign',
  },
  {
    args: {spends, transaction, vin: 0.5},
    description: 'An input index number is expected',
    error: 'ExpectedInputIndexNumberToCalculateV1HashToSign',
  },
  {
    args: {spends, transaction, annex: '50zz', vin: 0},
    description: 'An annex is expected to be a hex string',
    error: 'ExpectedAnnexHexStringToCalculateV1HashToSign',
  },
  {
    args: {transaction, spends: withFirst({script: '51', tokens: -1}), vin: 0},
    description: 'Spends are expected to have non negative tokens',
    error: 'ExpectedSpendTokensNumbersToCalculateV1HashToSign',
  },
  {
    args: {
      transaction,
      spends: withFirst({script: '51', tokens: 2 ** 60}),
      vin: 0,
    },
    description: 'Spends are expected to have precise tokens numbers',
    error: 'ExpectedSpendTokensNumbersToCalculateV1HashToSign',
  },
  {
    args: {transaction, spends: spends.slice(1), vin: 0},
    description: 'A spend is expected for every transaction input',
    error: 'ExpectedSpendForEachInputToCalculateV1HashToSign',
  },
  {
    args: {spends, transaction, vin: 9},
    description: 'The input index is expected to be a transaction input',
    error: 'ExpectedInputAtIndexToCalculateV1HashToSign',
  },
  {
    args: {spends, transaction, sighash: 129, vin: -1},
    description: 'The input index is expected to not be negative',
    error: 'ExpectedInputAtIndexToCalculateV1HashToSign',
  },
  {
    args: {transaction, spends: sparseSpends, vin: 0},
    description: 'A spend is expected for every input',
    error: 'ExpectedSpendScriptHexStringsToCalculateV1HashToSign',
  },
  {
    args: {transaction, sighash: 129, spends: sparseSpends, vin: 1},
    description: 'A spend is expected for every input when anyone pays',
    error: 'ExpectedSpendScriptHexStringsToCalculateV1HashToSign',
  },
  {
    args: {transaction, spends: oversizedSpends, vin: 0},
    description: 'Oversized spends are rejected without walking them',
    error: 'ExpectedSpendForEachInputToCalculateV1HashToSign',
  },
  {
    description: 'Arguments are expected',
    error: 'ExpectedArrayOfSpendsToCalculateV1HashToSign',
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    if (!!error) {
      throws(() => v1HashToSign(args), new Error(error), 'Got expected err');
    } else {
      deepEqual(v1HashToSign(args), expected, 'Got expected result');
    }

    return end();
  });
});
