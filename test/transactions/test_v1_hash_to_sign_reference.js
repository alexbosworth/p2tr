const {deepEqual} = require('node:assert').strict;
const {equal} = require('node:assert').strict;
const test = require('node:test');

const {verifySchnorr} = require('tiny-secp256k1');

const {v1HashToSign} = require('./../../');

const hexAsBuffer = hex => Buffer.from(hex, 'hex');

// Cases from Bitcoin Core generated taproot reference tests via btcd
const tests = [
  {
    args: {
      spends: [
        {
          script: '5120860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
          tokens: 6678200,
        },
      ],
      transaction: 'd76dec3801bcb2054607a921b3c6df992a9486776863b28485e731a805931b6feb14221acfb00000000010ed51ba02f2876300000000001976a9145dabd582fbdb106f3f7460c03ce83bc27d461d0f88ac5802000000000000160014619b982e9f6832d2edb1a1ee4e7656a8d72c65e7c1000000',
      vin: 0,
    },
    description: 'Verify key path default sig hash',
    expected: {
      hash: '9c83d2ee0ff4caba5fe44ec72c917932beda282db3766b9b9c3acc091a2463f6',
      public_key: '860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
      signature: '9852b68a87443e7d0f8c72a0aefda4c1820b67a688b4e96fa603e9153677a222af819f875ec547bd48f98ba87cbade90524887f4e8a7b00b097b384f42e12f05',
    },
  },
  {
    args: {
      annex: '50ba592f23777ae38b527d1e68f48fbbd0597a4bd3512c0706cff7137b704520a6799688434c19b8a47faaa5b17c6887b3157b870a3c23288c8a8cbd09633106ac0a4ae8a59b92dbe9d5adb32aa66a90d0824a54e23936f4e8bd046cfff1c8d9b63774d6b0dbb485da602a7c96289a9aa07eb2248cb17ca8ad8af3b55c8b090e3abfda0e50755f980c8633d6044045c642c48ac87067',
      spends: [
        {
          script: '5120d7a74e7d66477e5ce18f223a8c348977bbded01f23ea87f4513721d36eca07d5',
          tokens: 7724762,
        },
        {
          script: '5120c72d052844e54654bf1b4ba7d482e0a32ceacfdb2b793a896c2e00e5d00b606a',
          tokens: 2670028,
        },
      ],
      transaction: '0200000002bcb2054607a921b3c6df992a9486776863b28485e731a805931b6feb14221acfc7000000009095a1b0dceb5f5568f8ada45d428630f512fb8efacd46682b4367b4edaf1985c5e4af4bb701000000a352ab8601a88993000000000017a914719f78084af863e000acd618ba76df97972236898739000000',
      vin: 1,
    },
    description: 'Verify key path default sig hash with annex',
    expected: {
      hash: '121cb6025393baa31979102c1c94db4e7d55cc07050eee1f07bf68903b48010e',
      public_key: 'c72d052844e54654bf1b4ba7d482e0a32ceacfdb2b793a896c2e00e5d00b606a',
      signature: 'f0e4b330642ae27577f78ac81fd5af3c439a3cd130a668505cbc284e002db55d4da4533c1ef02836b6accdf97a78c84bf65b784119ea6e705ebdea90575341c1',
    },
  },
  {
    args: {
      sighash: 129,
      spends: [
        {
          script: '5120086c5a8f8e6906e62f6d85a81f1ec942fa4d0768e046e2c41c1e8b8749778d7d',
          tokens: 8262830,
        },
        {
          script: '5120860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
          tokens: 5054067,
        },
      ],
      transaction: '0200000002bcb2054607a921b3c6df992a9486776863b28485e731a805931b6feb14221acffb000000003c3851e2dff9d694a434b13abfbbd618e2ece4460f24b4821cf47d5afc481a386c59565c2b01000000a55d69fe016a56890000000000160014f19f1969da9e474444a7b8fc50ae71f46e1eb796cd000000',
      vin: 1,
    },
    description: 'Verify key path all and anyone can pay sig hash',
    expected: {
      hash: '1949aac29fd3681ed0f0e3d0de32d77a6bda0760773d8189bb3ec2e14a14d428',
      public_key: '860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
      signature: '86c6eec7193da1b5455bcf273a3a16114ee645411225a833cdd0a32e9dfd78b089bbf36f4e9af0c6d026973e0f1887dd6d29e2337079ae5afb26e1cfcefc1b3f',
    },
  },
  {
    args: {
      annex: '503f8c9a366ad4b7874653c110b34a04d85573ccceebbf42bb1624f0fd511c90cbbff3e616b6e563b6a73d39a2261da87df0319d882f80ff1170aabe48774ae76b5d4ed0326f39bfe14af90791d2ad0670d71d2718dbc542525425a8198447b90be5b28a57ac002e78f0eeb72f5044ee454bd21c76d3aba39e7a0f15573b735227331fda5d20883ed980e3d3ac53009493fd8ab45ecad062ed5b18373454e2fc9cc2a7c57e71614a42338273be8852e9f1df3a287ed0bd698afd025d027622799f917b7b29f4a37e2679a6b8e4e696655e7bc45e',
      sighash: 129,
      spends: [
        {
          script: '5120bb20e6409e7fbcbcf1a8716a3f89f05af40f970979e4b2f45be7c2d2ab8f00b7',
          tokens: 2216346,
        },
        {
          script: '512068810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
          tokens: 946578,
        },
      ],
      transaction: '0200000002dceb5f5568f8ada45d428630f512fb8efacd46682b4367b4edaf1985c5e4af4ba800000000d44957fc60f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d9127059000000009e3999d502b1992d00000000001976a9145dabd582fbdb106f3f7460c03ce83bc27d461d0f88ac58020000000000001976a91490770ceff2b1c32e9dbf952fbe65b04a54d1949388ace6010000',
      vin: 1,
    },
    description: 'Verify key path all and anyone can pay sig hash with annex',
    expected: {
      hash: 'c2b7e1ce6f071229a6b9b0a0f481b18711d18b9a3e88033eb07fb7c9c114c6a5',
      public_key: '68810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
      signature: 'a69703bebdc49ffe28abcf4254c1e74f8ec62adde182675482310127231ce7fd145b0804a7e3b6a31c29921730a32ba8172061616170deff64acf66b7623ce9e',
    },
  },
  {
    args: {
      sighash: 130,
      spends: [
        {
          script: '5120860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
          tokens: 3683489,
        },
      ],
      transaction: '01000000018bd9b9012d1e9d0bc9c34df9d487a1d5663f1b37dbd4a857a2bddcbe25f0d0c44401000000b1151faf01043f0b00000000001600149d38710eb90e420b159c7a9263994c88e6810bc70bcbd924',
      vin: 0,
    },
    description: 'Verify key path none and anyone can pay sig hash',
    expected: {
      hash: 'ab6b1ba1b9b12825f081a124fbf95b5070840e669cf804c31426563e1b4d1611',
      public_key: '860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
      signature: 'c8d082fd536dc393bbe63bcb99dfe609a785a548abee33b3216dbaf05dfa98af96156992a9fe4379615e11109a1e061f91047150302685f8055bf5695655d210',
    },
  },
  {
    args: {
      annex: '507a06e1db1b486066c7a31bb8825a8d4302e904a212edeb9483bce2e1e7bfc2face2c9d48f67629594d3117b8c3ef6e71a386fe8f45378203b251d4b128acaa7269',
      sighash: 130,
      spends: [
        {
          script: '51201ca29abe36def88662b96aa36425514db4706e1e50a53467368d6fc22d19b945',
          tokens: 7641416,
        },
        {
          script: '5120c72d052844e54654bf1b4ba7d482e0a32ceacfdb2b793a896c2e00e5d00b606a',
          tokens: 1239648,
        },
      ],
      transaction: '0100000002bcb2054607a921b3c6df992a9486776863b28485e731a805931b6feb14221acf2101000000cfe0b1b560f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d912701701000000d6dee7570105fc0400000000001976a914c629d61df58baceae110d15eb5b55e144268615388ac4c000000',
      vin: 1,
    },
    description: 'Verify key path none and anyone can pay sig hash with annex',
    expected: {
      hash: '5d7052d6e9610eed3c16fa01d3be0775ef672b6098f4913d2123a0e2d1061215',
      public_key: 'c72d052844e54654bf1b4ba7d482e0a32ceacfdb2b793a896c2e00e5d00b606a',
      signature: 'a9a463c57f5b1cc5842c32f6861eeb98c56b3095b2197f0179969ef076ab25d20d39b7716feadb72ac981c7987e20c4b8515b4f9c3b8c492e0c03343b569cc2e',
    },
  },
  {
    args: {
      sighash: 131,
      spends: [
        {
          script: '5120860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
          tokens: 7631967,
        },
      ],
      transaction: '0200000001bcb2054607a921b3c6df992a9486776863b28485e731a805931b6feb14221acf5000000000de02e99601bf326c000000000017a9141d5a2c690c3e2dacb3cead240f0ce4a273b9d0e4876d010000',
      vin: 0,
    },
    description: 'Verify key path single and anyone can pay sig hash',
    expected: {
      hash: '81fcdfc87e13c07700ce17463198f34d2f3132c90f38fb2711002e7544cd4e63',
      public_key: '860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
      signature: 'ab872e6a59e30e38791afbd7e3e528b83731d6ec6a91b4a195a975bb55dcaa8f2c6b2d1254846413fbd7ddc33eadcd632914a4b1726ad459f5156be39b459dda',
    },
  },
  {
    args: {
      annex: '50c1e8ebef0ff5a53599a24f57ac480c27d919b1eb13fd98fac93df728ce6b0b78ce1d3365a0bc169463accb988a490f1076f186525a9fd9c3c8b2a4027b15574d015bf2d1ef1fca000ea1d8be5fa4ad17',
      sighash: 131,
      spends: [
        {
          script: '512068810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
          tokens: 1015309,
        },
        {
          script: '5120c09854f56274e1d35482cf8e2025d8ad7496c75563e822d6c9c7b32cf3be83f2',
          tokens: 1171498,
        },
      ],
      transaction: '010000000260f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d912707301000000b075f9f160f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d912703a000000004772b9bc03c6971e00000000001976a91497b8b6d3828f12a792c9de6df78e0b1514b7967688ac580200000000000016001428425a8aab0a57cd9398c2c78c3d097fe1a397a658020000000000001976a914c629d61df58baceae110d15eb5b55e144268615388ac66000000',
      vin: 0,
    },
    description: 'Verify key path single and anyone can pay sig hash with annex',
    expected: {
      hash: '24aafc6052575e15a6d1abf13aac50221bc58f704d32ed924d712caa71270809',
      public_key: '68810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
      signature: 'a4d66911b9fab85fa454ff79e7aacdb46a0cfb135b676c3088d4188b6d8eedfd4b6a7e5d091228483a946f396a7eb7a52e036fab36c42ea72842463904828f69',
    },
  },
  {
    args: {
      sighash: 1,
      spends: [
        {
          script: '5120860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
          tokens: 5368686,
        },
      ],
      transaction: '0100000001dff9d694a434b13abfbbd618e2ece4460f24b4821cf47d5afc481a386c59565ca500000000141df85c01b8e702000000000017a9141d5a2c690c3e2dacb3cead240f0ce4a273b9d0e48727030000',
      vin: 0,
    },
    description: 'Verify key path all sig hash',
    expected: {
      hash: 'a6b4daf093eddc257fc98d52b330fe0fbf816df380a530d178e7206534c3f571',
      public_key: '860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
      signature: 'b73e5396a76e0c5e3fc6e042edaa12f5a8a8be428d19c023c1afa7b5c9d55f14e0276261e40dd940704155e3015fb3ba68c2f62369c387a53e54c4875f79bb29',
    },
  },
  {
    args: {
      annex: '50a6662878d52eebaa6f34ef95f87d4bf918bba5d86f3d58af5e7e288defcc6458195b238ae1d4a6427aaaaefa27dddac2f2179e9b8a9837493cf2455442f766305458394d3c339a8641cf4754553b7edf7041082b614ac31ae27981582800872d7b905db993679f9d4ad82e53560699768884e562204d24f16cbff9214fe5c7cef3d032dbadf0f28a05dc672c096a1e2f7e2e35bcc9412ae6132e1ca089f46532dd90f9cd4effb389c0c6cab868a6e09eb482a5e93a0efcfe82eb4bbf3fdc1d3f787ce792e83d3e319d3bec10cf7f5c',
      sighash: 1,
      spends: [
        {
          script: '512068810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
          tokens: 6771727,
        },
        {
          script: '51205857fc26f723a58058d8b22639f4b33f8ef23084aa37309f77fdf87ef7a99b1a',
          tokens: 5930724,
        },
        {
          script: '5120860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
          tokens: 1000338,
        },
      ],
      transaction: '0100000003bcb2054607a921b3c6df992a9486776863b28485e731a805931b6feb14221acf8801000000e3859977dff9d694a434b13abfbbd618e2ece4460f24b4821cf47d5afc481a386c59565c1f0200000017508a9f60f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d912708601000000d56fc4e201266d0000000000001600149d38710eb90e420b159c7a9263994c88e6810bc7e89ca15d',
      vin: 0,
    },
    description: 'Verify key path all sig hash with annex',
    expected: {
      hash: 'd85097443c42d824b1cf4175f5d4ea912e26a0ecd4754ae133d46b82bd216f37',
      public_key: '68810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
      signature: '809ad1df077d70287fc6ca0fc5f8a1334cd61d3393cf6df7e2e7a1d05d9a944d601000ba5834308063fcafae4b7148cd701ea67464b78b3b8143543cff545478',
    },
  },
  {
    args: {
      sighash: 2,
      spends: [
        {
          script: '512068810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
          tokens: 4985943,
        },
      ],
      transaction: '26bea3fc01dff9d694a434b13abfbbd618e2ece4460f24b4821cf47d5afc481a386c59565c970100000075c2f08501cec6000000000000160014619b982e9f6832d2edb1a1ee4e7656a8d72c65e7bc98653d',
      vin: 0,
    },
    description: 'Verify key path none sig hash',
    expected: {
      hash: '1f86fa68234361be8256dbd39136912cb2d7a5037b04459e56114591221552c7',
      public_key: '68810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
      signature: '2eaa8d5c089018ad5270968232d49205851ae61fce62758bd75b66eb5f615fa421a3365c10fe5f11234c962ded42d732ce69c3aa764a03d4d87b859c333e8a41',
    },
  },
  {
    args: {
      annex: '501e50790708f3c0d8f1b46f37ff1084b6a4d5423da1665f3c27dfe8224bccd17e478ce1444c4da453e399f233e7c7d2668ab1f6ca02ba9ad5b2496606704a6748265ce43a0316ea3cc86819a9881b08a8220ecd8184d9229ee69552df464bdfbe7d7dc2fa3295f277d9fa7e90525a',
      sighash: 2,
      spends: [
        {
          script: '512024241b8c28db08f46e2039187a480378b2a1ee734bde764c6e80647709b09b47',
          tokens: 1056769,
        },
        {
          script: '512081f3e2c470dc60fc961d81e2d216f02fa45ed4c5eaf6bbbfbde0597598d4a1a0',
          tokens: 4084105,
        },
      ],
      transaction: '010000000260f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d91270f4010000009c66389e8bd9b9012d1e9d0bc9c34df9d487a1d5663f1b37dbd4a857a2bddcbe25f0d0c4a601000000edc649680396c34c0000000000160014f19f1969da9e474444a7b8fc50ae71f46e1eb796580200000000000017a914719f78084af863e000acd618ba76df97972236898758020000000000001976a9145dabd582fbdb106f3f7460c03ce83bc27d461d0f88acbd5a055c',
      vin: 0,
    },
    description: 'Verify key path none sig hash with annex',
    expected: {
      hash: '6696db3db0ceb808c9d0499cf3c01d040bf45ecfcdad9719a7e9dc22759ad2f5',
      public_key: '24241b8c28db08f46e2039187a480378b2a1ee734bde764c6e80647709b09b47',
      signature: 'f68fa9407bb9c6c147d0bcf5b59479a1744fc235eaf3f2d82d3a681179c902382a8f1302caeb069ade2252ba144b15a72015e6aee0577f7b247e01c10f879a9e',
    },
  },
  {
    args: {
      sighash: 3,
      spends: [
        {
          script: '5120860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
          tokens: 1210461,
        },
      ],
      transaction: '010000000160f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d91270410000000011ab04a302b6940f000000000017a914472b5d2e0c04ba5495728dd81d0885af2587df47875802000000000000160014deb4696df95e4685eae8f9ff2e77fc7edabbe2fc40030000',
      vin: 0,
    },
    description: 'Verify key path single sig hash',
    expected: {
      hash: 'aa512d4f5fd81001b22b856eb07a7f04b2d27573c0d82727240bdef3d8eae7e4',
      public_key: '860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
      signature: '671024994d289f8082e67b82ad6c507ae04d157119b587baff5ad260381797efb62a929e26d45f8965e5bd110b3aef395b702fd402ff517d175be30d7cf3f09a',
    },
  },
  {
    args: {
      annex: '508321106f9aff90ba27dc13d2ef81cc94ec2f8f1ea854ca3e0ce292ddcbf4d61e2320f8ce08a36e0b4d4037a452252b79ea015cca303607d8de1470da0b0507b6c9817fd30b6678079111ab7673f017f0cd07f5291141bb36d639d9bd932f1853f6dacc8a6f3f34a35d2cfb85ba80aea6b542981232e8c2ea969a99809e00fb4dfbbb46b84275821dfa0c46bef0f8542b045f39bfeec1dee1488dce01d411708e73d8566d2887099ec45ec09aaca37d1d4fc453492b958a8397e8668a88043529c055b0dc38b5bfa62c49',
      sighash: 3,
      spends: [
        {
          script: '512068810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
          tokens: 970883,
        },
      ],
      transaction: '020000000160f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d912700a02000000307a10d802eece0b000000000016001428425a8aab0a57cd9398c2c78c3d097fe1a397a6580200000000000017a914719f78084af863e000acd618ba76df9797223689874f040000',
      vin: 0,
    },
    description: 'Verify key path single sig hash with annex',
    expected: {
      hash: '5313bf005148d8726d75c9b07e0a7a00a006be9d493ea0795741e29f21bfbba5',
      public_key: '68810aef011b819679577c24f008f8785d9903d2c43eb118d09024962a03144e',
      signature: 'dbcb129ebf4f1e8201527e18f1d2be57cecffd27cf05ac2766de001634d77f1ab28efeeca801991ab3f57bba5e5dafbe42ccb0de07ef2a2a2e2e8180178b23f0',
    },
  },
  {
    args: {
      leaf: {
        script: '207d732801de7e0c866f2462f29c14b63e555159b62ba93a5d5963d1c04795f936ac',
        version: 192,
      },
      spends: [
        {
          script: '5120c117fdddb90a3f1a4803136a1531a36879999867f6c1969f4ff0fed79ac77cc2',
          tokens: 4076647,
        },
        {
          script: '00201c085867a8a36cc3b43fbed118fb6a6a2b3372fa424ec2d949bf17badd0269e3',
          tokens: 4860383,
        },
      ],
      transaction: '02000000028bd9b9012d1e9d0bc9c34df9d487a1d5663f1b37dbd4a857a2bddcbe25f0d0c40502000000389ef4cfdff9d694a434b13abfbbd618e2ece4460f24b4821cf47d5afc481a386c59565cee01000000e0711392020eb285000000000017a914472b5d2e0c04ba5495728dd81d0885af2587df47875802000000000000160014f19f1969da9e474444a7b8fc50ae71f46e1eb796e55e102f',
      vin: 0,
    },
    description: 'Verify script path default sig hash',
    expected: {
      hash: 'f26acd4cbb933f6401c56d445e053b07d15fe023ed7341e7f4e8ec01dab3125e',
      public_key: '7d732801de7e0c866f2462f29c14b63e555159b62ba93a5d5963d1c04795f936',
      signature: 'fc777bfd39e7a40f276038dc2bc4c815879daf9a58586353d6f3f85ee628a1c2dd5353de835c4020bd07ff63da79a03d921019893ee36314ae0ef668da1c456f',
    },
  },
  {
    args: {
      annex: '502ed118eab16e576a66fc0f0979ed6e0b1f1c027f87c826',
      leaf: {
        script: '20871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20ac',
        version: 192,
      },
      spends: [
        {
          script: '51205ac64cb5aeb40708d1f7499406291fd8487a0b8d6b028f8783495d150925a7bb',
          tokens: 1060986,
        },
        {
          script: '512012b975b505febce3d90537f513ce86dc778c6aa76aa4c7c143b3b99f1662d22e',
          tokens: 4334622,
        },
      ],
      transaction: '8a55f3a20260f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d9127021000000004a3d07fb8bd9b9012d1e9d0bc9c34df9d487a1d5663f1b37dbd4a857a2bddcbe25f0d0c40e01000000ff9e6bf701948e070000000000160014619b982e9f6832d2edb1a1ee4e7656a8d72c65e7fb010000',
      vin: 1,
    },
    description: 'Verify script path default sig hash with annex',
    expected: {
      hash: '9ae81a330506cc2fa405724652f4bec4741de56a2906aa3a874391e9fa6c35d1',
      public_key: '871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20',
      signature: '5411ab388a5e613c9f5563c8b99b26cd7efa5ace3b7518b8bed09cf3cf08999db537d3a1ef3cc511f889c92b1c3f6f6cc31c665512cef9f588c9e6259cd6e1cb',
    },
  },
  {
    args: {
      leaf: {
        script: '20871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20ac',
        version: 192,
      },
      sighash: 129,
      spends: [
        {
          script: '512012b975b505febce3d90537f513ce86dc778c6aa76aa4c7c143b3b99f1662d22e',
          tokens: 3716167,
        },
        {
          script: '512041c21a039e22b4c62c3aba6b6aeaf308dac861e9dfa80f1544cfdbe544b0d99b',
          tokens: 3591229,
        },
      ],
      transaction: '02000000028bd9b9012d1e9d0bc9c34df9d487a1d5663f1b37dbd4a857a2bddcbe25f0d0c43d010000008a18adb58bd9b9012d1e9d0bc9c34df9d487a1d5663f1b37dbd4a857a2bddcbe25f0d0c4000000000016efe5ec02e2766c000000000017a9148f07d0f98cfe0d6aff29ca20bcda3fa9308393748758020000000000001976a91490770ceff2b1c32e9dbf952fbe65b04a54d1949388ac05000000',
      vin: 0,
    },
    description: 'Verify script path all and anyone can pay sig hash',
    expected: {
      hash: '24e1e9ac0df0adb71accb647c1595f3c2e11106d9b6ae4c21ad1e7ef74ba648e',
      public_key: '871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20',
      signature: '771bc9c7f412418640737a6c0afed578a4b8c78dcddc73a90d10e6acb2eb12a6fe8a32012fd9aeda27adccbe1eb3e7f0dab702af25480ae5f95598e333ce30c9',
    },
  },
  {
    args: {
      annex: '50f58c',
      leaf: {
        script: '20871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20ac',
        version: 192,
      },
      sighash: 129,
      spends: [
        {
          script: '512012b975b505febce3d90537f513ce86dc778c6aa76aa4c7c143b3b99f1662d22e',
          tokens: 1993307,
        },
        {
          script: '5120a30b9ec0293a7d9469ba59688876e580c43929cab6dae613a98b7270f0f04b32',
          tokens: 2066214,
        },
      ],
      transaction: '83cc59aa02dceb5f5568f8ada45d428630f512fb8efacd46682b4367b4edaf1985c5e4af4bca010000003af476dbdceb5f5568f8ada45d428630f512fb8efacd46682b4367b4edaf1985c5e4af4bc6000000006aef47a201686f3a00000000001976a91497b8b6d3828f12a792c9de6df78e0b1514b7967688ac94020000',
      vin: 0,
    },
    description: 'Verify script path all and anyone can pay sig hash with annex',
    expected: {
      hash: 'cfecd90d464db989f808bff9b6ca27e353c375d2c2aed2b31ebb73d6592bda7e',
      public_key: '871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20',
      signature: '410a83dce0fc1f4b869e6ebad4e96ff5ac038efae48abdd4cd1994cb17db7fd9bac8a598e83f75fed7e9ee950253d942154f170267123240e9fa4e1a842beb9c',
    },
  },
  {
    args: {
      leaf: {
        script: '20871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20ac',
        version: 192,
      },
      sighash: 131,
      spends: [
        {
          script: '512012b975b505febce3d90537f513ce86dc778c6aa76aa4c7c143b3b99f1662d22e',
          tokens: 1007286,
        },
        {
          script: 'a914a68ade9e67dbb5e8acf044461cfd5bd8dcf592c387',
          tokens: 5078225,
        },
      ],
      transaction: '010000000260f8b8616e71e7ed05613145ce7cda782ac9861e64f9ce24e333ca1e91d9127090010000005ac683e2dff9d694a434b13abfbbd618e2ece4460f24b4821cf47d5afc481a386c59565c380000000038d3a0f20107b609000000000017a914f017945d4d088c7d42ab3bcbc1adce51d74fbd9f87cd821a49',
      vin: 0,
    },
    description: 'Verify script path single and anyone can pay sig hash',
    expected: {
      hash: '3d6bc1c341848b8c07b6854deb4d02b443fdf102bdbbb0f402edfb5c5d6493b3',
      public_key: '871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20',
      signature: 'a01258475bcb19795d0a725f8bb820d8094e9dfe0f9dbfb98fb7b7d8f4fa18acc75b50b3674fb8e4287b02b2fa9b5e7a993ad4a040674610b3531bcfc24be741',
    },
  },
  {
    args: {
      leaf: {
        script: '20871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20ac',
        version: 192,
      },
      sighash: 1,
      spends: [
        {
          script: '5120860597d3b29a47949c68e53703a7c358236fede9036ee1439f49b54ea72cb70b',
          tokens: 6554153,
        },
        {
          script: '5120d767e62fcc8e1bdc4b74e073e2be32f51425a180d82e9ffb428311c4083f028f',
          tokens: 5220836,
        },
        {
          script: '512012b975b505febce3d90537f513ce86dc778c6aa76aa4c7c143b3b99f1662d22e',
          tokens: 5596391,
        },
      ],
      transaction: '53f634e403bcb2054607a921b3c6df992a9486776863b28485e731a805931b6feb14221acf8d00000000fb2721ebdff9d694a434b13abfbbd618e2ece4460f24b4821cf47d5afc481a386c59565c86000000001da8c8acdff9d694a434b13abfbbd618e2ece4460f24b4821cf47d5afc481a386c59565c5c000000003f491bb602892f0601000000001976a9145dabd582fbdb106f3f7460c03ce83bc27d461d0f88ac5802000000000000160014619b982e9f6832d2edb1a1ee4e7656a8d72c65e7ad000000',
      vin: 2,
    },
    description: 'Verify script path all sig hash',
    expected: {
      hash: '5c94089491f65ad1e65a9801409f3845613be7d9d85e86f30a6a1a4de8fede12',
      public_key: '871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20',
      signature: '83612559b0673fa4042d1e6bdb6d5f9b8451f0132ad5913994aa6774bab5bfb6490f9ae076c61e175b90db6e63400952c4150dc28fcf447661e34f82a44167ff',
    },
  },
  {
    args: {
      leaf: {
        script: '20871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20ac',
        version: 192,
      },
      sighash: 2,
      spends: [
        {
          script: 'a91468f63610c45a6790781558e4d5ce83e16e8f3f3b87',
          tokens: 2592784,
        },
        {
          script: '512012b975b505febce3d90537f513ce86dc778c6aa76aa4c7c143b3b99f1662d22e',
          tokens: 3844822,
        },
      ],
      transaction: '0200000002dceb5f5568f8ada45d428630f512fb8efacd46682b4367b4edaf1985c5e4af4b7d00000000bdb388de8bd9b9012d1e9d0bc9c34df9d487a1d5663f1b37dbd4a857a2bddcbe25f0d0c42302000000684f888f0147fd2300000000001976a91490770ceff2b1c32e9dbf952fbe65b04a54d1949388ac5ac08453',
      vin: 1,
    },
    description: 'Verify script path none sig hash',
    expected: {
      hash: 'db12de5937fb8b12b0de5d244779f16b87d3177b6610d9dd25b15b81e00b0cad',
      public_key: '871bf677dcc1eeea213f60505c1c9f1695f8b7d2ee8bbacb3ba246e9f1e57e20',
      signature: '1dfc303e1378c5b9638d5df1ab09ea73422f921a0aed50d9e94c1a02e70d05165f0cb1a872baabd755d0358941dcc25e9c7a0ff6012c7d1b795707462c885079',
    },
  },
];

tests.forEach(({args, description, expected}) => {
  return test(description, (t, end) => {
    const {hash} = v1HashToSign(args);

    deepEqual(hash, expected.hash, 'Got expected result');

    const isValid = verifySchnorr(
      hexAsBuffer(hash),
      hexAsBuffer(expected.public_key),
      hexAsBuffer(expected.signature)
    );

    equal(isValid, true, 'Signature is valid for hash to sign');

    return end();
  });
});
