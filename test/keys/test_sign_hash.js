const {createHash} = require('node:crypto');
const {equal} = require('node:assert').strict;
const test = require('node:test');
const {throws} = require('node:assert').strict;

const ecc = require('tiny-secp256k1');

const {signHash} = require('./../../');
const {v1OutputScript} = require('./../../');

const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const isZeroed = buffer => buffer.every(n => n === 0);
const modulePath = require.resolve('./../../keys/sign_hash');
const outputKey = script => script.slice('5120'.length);
const sha256 = preimage => createHash('sha256').update(preimage).digest();
const {signSchnorr} = ecc;
const {verifySchnorr} = ecc;

// Load the method again so that it picks up mocked curve methods
const reloaded = () => {
  delete require.cache[modulePath];

  const method = require(modulePath);

  delete require.cache[modulePath];

  return method;
};

// Keys and hashes from the BIP 341 wallet test vectors key path spending data
const tests = [
  {
    args: {
      private_key: '6b973d88838f27366ed61c9ad6367663045cb456e28335c109e30717ae0c6baa',
      public_key: '02d6889cb081036e0faefa3a35157ad71086b123b2b144b649798b494c300a961d',
      sign_hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555',
    },
    description: 'Sign hash with no script tree hash',
  },
  {
    args: {
      hash: '5b75adecf53548f3ec6ad7d78383bf84cc57b55a3127c72b9a2481752dd88b21',
      private_key: '1e4da49f6aaf4e5cd175fe08a32bb5cb4863d963921255f33d3bc31e1343907f',
      public_key: '02187791b6f712a8ea41c8ecdd0ee77fab3e85263b37e1ec18a3651926b3a6cf27',
      sign_hash: '325a644af47e8a5a2591cda0ab0723978537318f10e6a63d4eed783b96a71a4d',
    },
    description: 'Sign hash with a leaf hash',
  },
  {
    args: {
      hash: 'c525714a7f49c28aedbbba78c005931a81c234b2f6c99a73e4d06082adc8bf2b',
      private_key: 'd3c7af07da2d54f7a7735d3d0fc4f0a73164db638b2f2f7c43f711f6d4aa7e64',
      public_key: '0393478e9488f956df2396be2ce6c5cced75f900dfa18e7dabd2428aae78451820',
      sign_hash: 'bf013ea93474aa67815b1b6cc441d23b64fa310911d991e713cd34c7f5d46669',
    },
    description: 'Sign hash with a high public key',
  },
  {
    args: {
      hash: 'ccbd66c6f7e8fdab47b3a486f59d28262be857f30d4773f2d5ea47f7761ce0e2',
      private_key: 'f36bb07a11e469ce941d16b63b11b9b9120a84d9d87cff2c84a8d4affb438f4e',
      public_key: '02e0dfe2300b0dd746a3f8674dfd4525623639042569d829c7f0eed9602d263e6f',
      sign_hash: '4f900a0bae3f1446fd48490c2958b5a023228f01661cda3496a11da502a7f7ef',
    },
    description: 'Sign hash with a tree hash',
  },
  {
    args: {
      hash: '2f6b2c5397b6d68ca18e09a3f05161668ffe93a988582d55c6f07bd5b3329def',
      private_key: '415cfe9c15d9cea27d8104d5517c06e9de48e2f986b695e4f5ffebf230e725d8',
      public_key: '0355adf4e8967fbd2e29f20ac896e60c3b0f1d5b0efa9d34941b5958c7b0a0312d',
      sign_hash: '15f25c298eb5cdc7eb1d638dd2d45c97c4c59dcaec6679cfc16ad84f30876b85',
    },
    description: 'Sign hash with a high key and a tree hash',
  },
  {
    args: {
      hash: '6c2dc106ab816b73f9d07e3cd1ef2c8c1256f519748e0813e4edd2405d277bef',
      private_key: 'c7b0e81f0a9a0b0499e112279d718cca98e79a12e2f137c72ae5b213aad0d103',
      public_key: '02ee4fe085983462a184015d1f782d6a5f8b9c2b60130aff050ce221ecf3786592',
      sign_hash: 'cd292de50313804dabe4685e83f923d2969577191a3e1d2882220dca88cbeb10',
    },
    description: 'Sign hash for none and anyone can pay',
  },
  {
    args: {
      hash: 'ab179431c28d3b68fb798957faf5497d69c883c6fb1e1cd9f81483d87bac90cc',
      private_key: '77863416be0d0665e517e1c375fd6f75839544eca553675ef7fdf4949518ebaa',
      public_key: '03f9f400803e683727b14f463836e1e78e1c64417638aa066919291a225f0e8dd8',
      sign_hash: 'cccb739eca6c13a8a89e6e5cd317ffe55669bbda23f2fd37b0f18755e008edd2',
    },
    description: 'Sign hash with a high key for all and anyone can pay',
  },
  {
    args: {
      private_key: '6b973d88838f27366ed61c9ad6367663045cb456e28335c109e30717ae0c6baa',
      public_key: 'd6889cb081036e0faefa3a35157ad71086b123b2b144b649798b494c300a961d',
      sign_hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555',
    },
    description: 'Sign hash with an x only public key',
  },
  {
    args: {
      private_key: '6b973d88838f27366ed61c9ad6367663045cb456e28335c109e30717ae0c6b',
      public_key: '02d6889cb081036e0faefa3a35157ad71086b123b2b144b649798b494c300a961d',
      sign_hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555',
    },
    description: 'A private key hex string is expected',
    error: 'ExpectedPrivateKeyHexStringToSignHash',
  },
  {
    args: {
      private_key: '0000000000000000000000000000000000000000000000000000000000000000',
      public_key: '02d6889cb081036e0faefa3a35157ad71086b123b2b144b649798b494c300a961d',
      sign_hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555',
    },
    description: 'A valid private key is expected',
    error: 'ExpectedValidPrivateKeyToSignHash',
  },
  {
    args: {
      private_key: '6b973d88838f27366ed61c9ad6367663045cb456e28335c109e30717ae0c6baa',
      public_key: '02d6889cb081036e0faefa3a35157ad71086b123b2b144b649798b494c300a961d',
      sign_hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d5',
    },
    description: 'A hash to sign hex string is expected',
    error: 'ExpectedHashToSignHexStringToSignHash',
  },
  {
    args: {
      private_key: '6b973d88838f27366ed61c9ad6367663045cb456e28335c109e30717ae0c6baa',
      public_key: '03d6889cb081036e0faefa3a35157ad71086b123b2b144b649798b494c300a961d',
      sign_hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555',
    },
    description: 'The public key parity is expected to match the private key',
    error: 'ExpectedPublicKeyForPrivateKeyToSignHash',
  },
  {
    args: {
      private_key: '6b973d88838f27366ed61c9ad6367663045cb456e28335c109e30717ae0c6baa',
      public_key: '02187791b6f712a8ea41c8ecdd0ee77fab3e85263b37e1ec18a3651926b3a6cf27',
      sign_hash: '2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555',
    },
    description: 'The public key is expected to match the private key',
    error: 'ExpectedPublicKeyForPrivateKeyToSignHash',
  },
  {
    description: 'Arguments are expected',
    error: 'ExpectedPrivateKeyHexStringToSignHash',
  },
];

tests.forEach(({args, description, error}) => {
  return test(description, (t, end) => {
    if (!!error) {
      throws(() => signHash(args), new Error(error), 'Got expected err');

      return end();
    }

    const {script} = v1OutputScript({
      hash: args.hash,
      internal_key: args.public_key,
    });

    const {signature} = signHash(args);

    // Signatures use fresh randomness so they are verified and not compared
    const isValid = verifySchnorr(
      hexAsBuffer(args.sign_hash),
      hexAsBuffer(outputKey(script)),
      hexAsBuffer(signature)
    );

    equal(isValid, true, 'Got a valid signature for the output key');

    return end();
  });
});

// Valid arguments for a key that has an odd public key
const signing = {
  private_key: '0b432b2677937381aef05bb02a66ecd012773062cf3fa2549e44f58ed2401710',
  public_key: '0325d1dff95105f5253c4022f628a996ad3a0d95fbf21d468a1b33f8c160d8f517',
  sign_hash: '325a644af47e8a5a2591cda0ab0723978537318f10e6a63d4eed783b96a71a4d',
};

test('Key bytes are cleared after signing', (t, end) => {
  const seen = [];

  // Keep references to the key and entropy that are passed to sign
  t.mock.method(ecc, 'signSchnorr', (hash, key, entropy) => {
    seen.push(entropy, key);

    equal(seen.some(isZeroed), false, 'Got a key and entropy to sign with');

    return signSchnorr(hash, key, entropy);
  });

  const {script} = v1OutputScript({internal_key: signing.public_key});

  const {signature} = reloaded()(signing);

  const isValid = verifySchnorr(
    hexAsBuffer(signing.sign_hash),
    hexAsBuffer(outputKey(script)),
    hexAsBuffer(signature)
  );

  equal(isValid, true, 'Got a valid signature for the output key');
  equal(seen.length, 2, 'Got a single signing');
  equal(seen.every(isZeroed), true, 'Got cleared key and entropy bytes');

  return end();
});

test('A tweak that negates the private key is not signed with', (t, end) => {
  const seen = [];

  // Adding a tweak that negates the key results in no key
  t.mock.method(ecc, 'privateAdd', key => {
    seen.push(key);

    return null;
  });

  throws(
    () => reloaded()(signing),
    new Error('ExpectedValidTweakedPrivateKeyToSignHash'),
    'Got expected err'
  );

  equal(seen.length, 1, 'Got a tweak attempt');
  equal(seen.every(isZeroed), true, 'Got cleared bytes after an error');

  return end();
});

test('A signature that fails to verify is not returned', (t, end) => {
  const seen = [];

  t.mock.method(ecc, 'signSchnorr', (hash, key, entropy) => {
    seen.push(entropy, key);

    // Return a signature that is for a different hash
    return signSchnorr(sha256(hash), key, entropy);
  });

  throws(
    () => reloaded()(signing),
    new Error('ExpectedValidSignatureForOutputKeyToSignHash'),
    'Got expected err'
  );

  equal(seen.length, 2, 'Got a signing attempt');
  equal(seen.every(isZeroed), true, 'Got cleared bytes after an error');

  return end();
});
