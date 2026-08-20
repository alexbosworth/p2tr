const {deepEqual} = require('node:assert').strict;
const test = require('node:test');

const {signHash} = require('./../../');

// Signatures from the BIP 341 wallet test vectors key path spending data
const tests = [
  {
    args: {
      private_key: '6b973d88838f27366ed61c9ad6367663045cb456e28335c109e30717ae0c6baa',
      public_key: '02d6889cb081036e0faefa3a35157ad71086b123b2b144b649798b494c300a961d',
      sign_hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555',
    },
    description: 'Sign hash with no script tree hash',
    expected: {
      signature: 'ed7c1647cb97379e76892be0cacff57ec4a7102aa24296ca39af7541246d8ff14d38958d4cc1e2e478e4d4a764bbfd835b16d4e314b72937b29833060b87276c',
    },
  },
  {
    args: {
      hash: '5b75adecf53548f3ec6ad7d78383bf84cc57b55a3127c72b9a2481752dd88b21',
      private_key: '1e4da49f6aaf4e5cd175fe08a32bb5cb4863d963921255f33d3bc31e1343907f',
      public_key: '02187791b6f712a8ea41c8ecdd0ee77fab3e85263b37e1ec18a3651926b3a6cf27',
      sign_hash: '325a644af47e8a5a2591cda0ab0723978537318f10e6a63d4eed783b96a71a4d',
    },
    description: 'Sign hash with a leaf hash',
    expected: {
      signature: '052aedffc554b41f52b521071793a6b88d6dbca9dba94cf34c83696de0c1ec35ca9c5ed4ab28059bd606a4f3a657eec0bb96661d42921b5f50a95ad33675b54f',
    },
  },
  {
    args: {
      hash: 'c525714a7f49c28aedbbba78c005931a81c234b2f6c99a73e4d06082adc8bf2b',
      private_key: 'd3c7af07da2d54f7a7735d3d0fc4f0a73164db638b2f2f7c43f711f6d4aa7e64',
      public_key: '0393478e9488f956df2396be2ce6c5cced75f900dfa18e7dabd2428aae78451820',
      sign_hash: 'bf013ea93474aa67815b1b6cc441d23b64fa310911d991e713cd34c7f5d46669',
    },
    description: 'Sign hash with a high public key',
    expected: {
      signature: 'ff45f742a876139946a149ab4d9185574b98dc919d2eb6754f8abaa59d18b025637a3aa043b91817739554f4ed2026cf8022dbd83e351ce1fabc272841d2510a',
    },
  },
  {
    args: {
      hash: 'ccbd66c6f7e8fdab47b3a486f59d28262be857f30d4773f2d5ea47f7761ce0e2',
      private_key: 'f36bb07a11e469ce941d16b63b11b9b9120a84d9d87cff2c84a8d4affb438f4e',
      public_key: '02e0dfe2300b0dd746a3f8674dfd4525623639042569d829c7f0eed9602d263e6f',
      sign_hash: '4f900a0bae3f1446fd48490c2958b5a023228f01661cda3496a11da502a7f7ef',
    },
    description: 'Sign hash with a tree hash',
    expected: {
      signature: 'b4010dd48a617db09926f729e79c33ae0b4e94b79f04a1ae93ede6315eb3669de185a17d2b0ac9ee09fd4c64b678a0b61a0a86fa888a273c8511be83bfd6810f',
    },
  },
  {
    args: {
      hash: '2f6b2c5397b6d68ca18e09a3f05161668ffe93a988582d55c6f07bd5b3329def',
      private_key: '415cfe9c15d9cea27d8104d5517c06e9de48e2f986b695e4f5ffebf230e725d8',
      public_key: '0355adf4e8967fbd2e29f20ac896e60c3b0f1d5b0efa9d34941b5958c7b0a0312d',
      sign_hash: '15f25c298eb5cdc7eb1d638dd2d45c97c4c59dcaec6679cfc16ad84f30876b85',
    },
    description: 'Sign hash with a high key and a tree hash',
    expected: {
      signature: 'a3785919a2ce3c4ce26f298c3d51619bc474ae24014bcdd31328cd8cfbab2eff3395fa0a16fe5f486d12f22a9cedded5ae74feb4bbe5351346508c5405bcfee0',
    },
  },
  {
    args: {
      hash: '6c2dc106ab816b73f9d07e3cd1ef2c8c1256f519748e0813e4edd2405d277bef',
      private_key: 'c7b0e81f0a9a0b0499e112279d718cca98e79a12e2f137c72ae5b213aad0d103',
      public_key: '02ee4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf3786592',
      sign_hash: 'cd292de50313804dabe4685e83f923d2969577191a3e1d2882220dca88cbeb10',
    },
    description: 'Sign hash for none and anyone can pay',
    expected: {
      signature: 'ea0c6ba90763c2d3a296ad82ba45881abb4f426b3f87af162dd24d5109edc1cdd11915095ba47c3a9963dc1e6c432939872bc49212fe34c632cd3ab9fed429c4',
    },
  },
  {
    args: {
      hash: 'ab179431c28d3b68fb798957faf5497d69c883c6fb1e1cd9f81483d87bac90cc',
      private_key: '77863416be0d0665e517e1c375fd6f75839544eca553675ef7fdf4949518ebaa',
      public_key: '03f9f400803e683727b14f463836e1e78e1c64417638aa066919291a225f0e8dd8',
      sign_hash: 'cccb739eca6c13a8a89e6e5cd317ffe55669bbda23f2fd37b0f18755e008edd2',
    },
    description: 'Sign hash with a high key for all and anyone can pay',
    expected: {
      signature: 'bbc9584a11074e83bc8c6759ec55401f0ae7b03ef290c3139814f545b58a9f8127258000874f44bc46db7646322107d4d86aec8e73b8719a61fff761d75b5dd9',
    },
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    const res = signHash(args);

    deepEqual(res, expected, 'Got expected result');

    return end();
  });
});
