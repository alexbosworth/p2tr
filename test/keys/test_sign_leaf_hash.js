const {createHash} = require('node:crypto');
const {deepEqual} = require('node:assert').strict;
const {equal} = require('node:assert').strict;
const {notEqual} = require('node:assert').strict;
const test = require('node:test');
const {throws} = require('node:assert').strict;

const ecc = require('tiny-secp256k1');

const {controlBlock} = require('./../../');
const {hashForTree} = require('./../../');
const {signHash} = require('./../../');
const {signLeafHash} = require('./../../');
const {v1HashToSign} = require('./../../');
const {v1OutputScript} = require('./../../');

const bufferAsHex = buffer => buffer.toString('hex');
const {compare} = Buffer;
const {concat} = Buffer;
const {from} = Buffer;
const hashLength = 32;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const isZeroed = buffer => buffer.every(n => n === 0);
const modulePath = require.resolve('./../../keys/sign_leaf_hash');
const sha256 = preimage => createHash('sha256').update(preimage).digest();
const {signSchnorr} = ecc;
const {verifySchnorr} = ecc;
const {xOnlyPointAddTweak} = ecc;

// Load the method again so that it picks up mocked curve methods
const reloaded = () => {
  delete require.cache[modulePath];

  const method = require(modulePath);

  delete require.cache[modulePath];

  return method;
};

// Check a signature against an x-only public key
const isSigned = ({hash, key, signature}) => {
  return verifySchnorr(
    hexAsBuffer(hash),
    hexAsBuffer(key),
    hexAsBuffer(signature)
  );
};

// A tagged hash as defined in BIP 340, derived separately from the library
const tagged = (tag, data) => {
  return sha256(concat([sha256(from(tag)), sha256(from(tag)), data]));
};

// Validate a control block the way BIP 341 defines for script path spends
const isCommitted = ({block, output, script}) => {
  const control = hexAsBuffer(block);
  const program = hexAsBuffer(script);

  const [versionAndParity] = control;
  const internalKey = control.subarray(1, 1 + hashLength);
  const path = control.subarray(1 + hashLength);

  const count = path.length / hashLength;

  const hashes = [...Array(count)].map((_, i) => {
    return path.subarray(i * hashLength, (i + 1) * hashLength);
  });

  const leaf = tagged('TapLeaf', concat([
    from([versionAndParity & 0xfe]),
    from([program.length]),
    program,
  ]));

  // Fold the path up to the root, sorting each pair of hashes
  const root = hashes.reduce((hash, sibling) => {
    return tagged('TapBranch', concat([hash, sibling].sort(compare)));
  },
  leaf);

  const tweak = tagged('TapTweak', concat([internalKey, root]));

  const tweaked = xOnlyPointAddTweak(internalKey, tweak);

  const outputKey = bufferAsHex(from(tweaked.xOnlyPubkey));

  return outputKey === output && tweaked.parity === (versionAndParity & 1);
};

// Private and public keys from the BIP 340 test vectors
const vectors = [
  {
    hash: '0000000000000000000000000000000000000000000000000000000000000000',
    private_key: '0000000000000000000000000000000000000000000000000000000000000003',
    public_key: 'f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
  },
  {
    hash: '243f6a8885a308d313198a2e03707344a4093822299f31d0082efa98ec4e6c89',
    private_key: 'b7e151628aed2a6abf7158809cf4f3c762e7160f38b4da56a784d9045190cfef',
    public_key: 'dff1d77f2a671c5f36183726db2341be58feae1da2deced843240f7b502ba659',
  },
  {
    hash: '7e2d58d8b3bcdf1abadec7829054f90dda9805aab56c77333024b9d0a508b75c',
    private_key: 'c90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b14e5c9',
    public_key: 'dd308afec5777e13121fa72b9cc1b7cc0139715309b086c960e18fd969774eb8',
  },
  {
    hash: 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
    private_key: '0b432b2677937381aef05bb02a66ecd012773062cf3fa2549e44f58ed2401710',
    public_key: '25d1dff95105f5253c4022f628a996ad3a0d95fbf21d468a1b33f8c160d8f517',
  },
];

const [, evenKey, internal, oddKey] = vectors;

const tests = [
  ...vectors.map((vector, i) => ({
    args: {private_key: vector.private_key, sign_hash: vector.hash},
    description: `Sign for the BIP 340 test vector ${i} key`,
    expected: {public_key: vector.public_key},
  })),
  {
    args: {
      private_key: oddKey.private_key.toUpperCase(),
      sign_hash: evenKey.hash.toUpperCase(),
    },
    description: 'Sign with upper case hex strings',
    expected: {public_key: oddKey.public_key},
  },
  {
    description: 'Arguments are expected',
    error: 'ExpectedPrivateKeyHexStringToSignLeafHash',
  },
  {
    args: {sign_hash: evenKey.hash},
    description: 'A private key is expected',
    error: 'ExpectedPrivateKeyHexStringToSignLeafHash',
  },
  {
    args: {
      private_key: evenKey.private_key.slice(2),
      sign_hash: evenKey.hash,
    },
    description: 'A private key of the full length is expected',
    error: 'ExpectedPrivateKeyHexStringToSignLeafHash',
  },
  {
    args: {
      private_key: `${evenKey.private_key}00`,
      sign_hash: evenKey.hash,
    },
    description: 'A private key that is not too long is expected',
    error: 'ExpectedPrivateKeyHexStringToSignLeafHash',
  },
  {
    args: {
      private_key: `zz${evenKey.private_key.slice(2)}`,
      sign_hash: evenKey.hash,
    },
    description: 'A private key hex string is expected',
    error: 'ExpectedPrivateKeyHexStringToSignLeafHash',
  },
  {
    args: {
      private_key: hexAsBuffer(evenKey.private_key),
      sign_hash: evenKey.hash,
    },
    description: 'A private key string is expected',
    error: 'ExpectedPrivateKeyHexStringToSignLeafHash',
  },
  {
    args: {
      private_key: '0000000000000000000000000000000000000000000000000000000000000000',
      sign_hash: evenKey.hash,
    },
    description: 'A private key above zero is expected',
    error: 'ExpectedValidPrivateKeyToSignLeafHash',
  },
  {
    args: {
      private_key: 'fffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141',
      sign_hash: evenKey.hash,
    },
    description: 'A private key below the curve order is expected',
    error: 'ExpectedValidPrivateKeyToSignLeafHash',
  },
  {
    args: {
      private_key: 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
      sign_hash: evenKey.hash,
    },
    description: 'A private key far above the curve order is not expected',
    error: 'ExpectedValidPrivateKeyToSignLeafHash',
  },
  {
    args: {private_key: evenKey.private_key},
    description: 'A hash to sign is expected',
    error: 'ExpectedHashToSignHexStringToSignLeafHash',
  },
  {
    args: {
      private_key: evenKey.private_key,
      sign_hash: evenKey.hash.slice(2),
    },
    description: 'A hash to sign of the full length is expected',
    error: 'ExpectedHashToSignHexStringToSignLeafHash',
  },
  {
    args: {
      private_key: evenKey.private_key,
      sign_hash: `0x${evenKey.hash.slice(2)}`,
    },
    description: 'A hash to sign hex string is expected',
    error: 'ExpectedHashToSignHexStringToSignLeafHash',
  },
  {
    args: {
      private_key: evenKey.private_key,
      sign_hash: hexAsBuffer(evenKey.hash),
    },
    description: 'A hash to sign string is expected',
    error: 'ExpectedHashToSignHexStringToSignLeafHash',
  },
];

tests.forEach(({args, description, error, expected}) => {
  return test(description, (t, end) => {
    if (!!error) {
      throws(() => signLeafHash(args), new Error(error), 'Got expected err');

      return end();
    }

    const {signature} = signLeafHash(args);

    // Signatures use fresh randomness so they are verified and not compared
    const isValid = isSigned({
      signature,
      hash: args.sign_hash,
      key: expected.public_key,
    });

    equal(signature.length, 128, 'Got a signature with no sighash byte');
    equal(isValid, true, 'Got a valid signature for the public key');

    return end();
  });
});

test('Signatures are valid for a range of private keys', (t, end) => {
  [...Array(64)].forEach((_, i) => {
    const key = Buffer.alloc(hashLength, i + 1);

    const [, ...publicKey] = ecc.pointFromScalar(key, true);

    const {signature} = signLeafHash({
      private_key: bufferAsHex(key),
      sign_hash: bufferAsHex(sha256(key)),
    });

    const isValid = isSigned({
      signature,
      hash: bufferAsHex(sha256(key)),
      key: bufferAsHex(from(publicKey)),
    });

    equal(isValid, true, `Got a valid signature for key ${i}`);
  });

  return end();
});

test('Signatures use fresh randomness', (t, end) => {
  const args = {private_key: oddKey.private_key, sign_hash: oddKey.hash};

  const signatures = [signLeafHash(args), signLeafHash(args)];

  const [first, second] = signatures.map(n => n.signature);

  notEqual(first, second, 'Got a different signature for the same hash');

  signatures.forEach(({signature}) => {
    const isValid = isSigned({
      signature,
      hash: oddKey.hash,
      key: oddKey.public_key,
    });

    equal(isValid, true, 'Got a valid signature');
  });

  return end();
});

test('Arguments are not changed by signing', (t, end) => {
  const args = {private_key: evenKey.private_key, sign_hash: evenKey.hash};

  signLeafHash(args);

  deepEqual(
    args,
    {private_key: evenKey.private_key, sign_hash: evenKey.hash},
    'Got unchanged arguments'
  );

  return end();
});

test('Key bytes are cleared after signing', (t, end) => {
  const seen = [];

  // Keep references to the key and entropy that are passed to sign
  t.mock.method(ecc, 'signSchnorr', (hash, key, entropy) => {
    seen.push({entropy, key, secret: bufferAsHex(from(key))});

    equal(isZeroed(entropy), false, 'Got entropy to sign with');

    return signSchnorr(hash, key, entropy);
  });

  const {signature} = reloaded()({
    private_key: evenKey.private_key,
    sign_hash: evenKey.hash,
  });

  const [{entropy, key, secret}] = seen;

  const isValid = isSigned({
    signature,
    hash: evenKey.hash,
    key: evenKey.public_key,
  });

  equal(seen.length, 1, 'Got a single signing');
  equal(secret, evenKey.private_key, 'Got signing with the private key');
  equal(isValid, true, 'Got a valid signature');
  equal(isZeroed(key), true, 'Got cleared private key bytes');
  equal(isZeroed(entropy), true, 'Got cleared entropy bytes');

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
    () => reloaded()({
      private_key: evenKey.private_key,
      sign_hash: evenKey.hash,
    }),
    new Error('ExpectedValidSignatureForPublicKeyToSignLeafHash'),
    'Got expected err'
  );

  equal(seen.length, 2, 'Got a signing attempt');
  equal(seen.every(isZeroed), true, 'Got cleared bytes after an error');

  return end();
});

test('Key bytes are cleared when signing fails', (t, end) => {
  const seen = [];

  t.mock.method(ecc, 'signSchnorr', (hash, key, entropy) => {
    seen.push(entropy, key);

    throw new Error('SigningFailure');
  });

  throws(
    () => reloaded()({
      private_key: evenKey.private_key,
      sign_hash: evenKey.hash,
    }),
    new Error('SigningFailure'),
    'Got expected err'
  );

  equal(seen.every(isZeroed), true, 'Got cleared bytes after a failure');

  return end();
});

// A tree with a leaf for an even key and a deeper leaf for an odd key
const leaves = [evenKey, oddKey].map(({public_key}) => {
  return {script: `20${public_key}ac`};
});

const [evenLeaf, oddLeaf] = leaves;

const branches = [evenLeaf, [oddLeaf, {script: '51', version: 250}]];

const output = v1OutputScript({
  hash: hashForTree({branches}).hash,
  internal_key: internal.public_key,
});

const outputKey = output.script.slice('5120'.length);

const input = (id, vout, sequence) => `${id.repeat(32)}${vout}00${sequence}`;

// A transaction that spends two outputs of the tree and has two outputs
const transaction = [
  '02000000',
  '02',
  input('aa', '00000000', 'ffffffff'),
  input('bb', '01000000', 'fdffffff'),
  '02',
  `e803000000000000160014${'11'.repeat(20)}`,
  `d007000000000000225120${'22'.repeat(32)}`,
  '00000000',
].join('');

const spends = [
  {script: output.script, tokens: 2000},
  {script: output.script, tokens: 3000},
];

const spending = [
  {key: evenKey, leaf: evenLeaf, name: 'an even key', vin: 0},
  {key: oddKey, leaf: oddLeaf, name: 'an odd key', vin: 1},
];

const annexes = [undefined, '50', `50${'ab'.repeat(300)}`];
const sighashes = [undefined, 0x00, 0x01, 0x02, 0x03, 0x81, 0x82, 0x83];

spending.forEach(({key, leaf, name, vin}) => {
  return test(`Control block commits the leaf of ${name}`, (t, end) => {
    const {block} = controlBlock({
      external_key: output.external_key,
      internal_key: internal.public_key,
      leaf_script: leaf.script,
      script_branches: branches,
    });

    const isValid = isCommitted({
      block,
      output: outputKey,
      script: leaf.script,
    });

    const isOther = isCommitted({block, output: outputKey, script: '52'});

    equal(isValid, true, 'Got a control block that commits to the leaf');
    equal(isOther, false, 'Got no commitment to a different script');
    equal(block.length, 66 + (vin + 1) * 64, 'Got a path for the depth');

    return end();
  });
});

spending.forEach(({key, leaf, name, vin}) => {
  return sighashes.forEach(sighash => {
    return annexes.forEach(annex => {
      const type = sighash === undefined ? 'no' : `0x${sighash.toString(16)}`;

      const description = [
        `Script path spend with ${name}`,
        `${type} sighash`,
        `${!annex ? 'no' : annex.length / 2 + ' byte'} annex`,
      ];

      return test(description.join(', '), (t, end) => {
        const args = {annex, sighash, spends, transaction, vin};

        const {hash} = v1HashToSign({...args, leaf});

        const {signature} = signLeafHash({
          private_key: key.private_key,
          sign_hash: hash,
        });

        // The witness signature has a sighash byte for non-default types
        const flag = !sighash ? '' : sighash.toString(16).padStart(2, '0');

        const witness = `${signature}${flag}`;

        const isValid = isSigned({hash, signature, key: key.public_key});

        const keySpend = v1HashToSign(args);

        equal(isValid, true, 'Got a valid signature for the leaf key');
        equal(witness.length, !sighash ? 128 : 130, 'Got witness length');
        notEqual(hash, keySpend.hash, 'Got a hash that commits to a leaf');

        // Leaf signatures must not be usable as key path signatures
        [hash, keySpend.hash].forEach(spendHash => {
          const isKeySpend = isSigned({
            signature,
            hash: spendHash,
            key: outputKey,
          });

          equal(isKeySpend, false, 'Got no signature for the output key');
        });

        // A signature for one input must not be valid for the other input
        const other = v1HashToSign({...args, leaf, vin: vin ? 0 : 1});

        const isOther = isSigned({
          signature,
          hash: other.hash,
          key: key.public_key,
        });

        equal(isOther, false, 'Got no signature for the other input');

        return end();
      });
    });
  });
});

test('Leaf signing is distinct from key path signing', (t, end) => {
  const args = {spends, transaction, vin: 0};

  const {hash} = v1HashToSign(args);

  const treeHash = hashForTree({branches}).hash;

  const keyPath = signHash({
    hash: treeHash,
    private_key: internal.private_key,
    public_key: internal.public_key,
    sign_hash: hash,
  });

  const untweaked = signLeafHash({
    private_key: internal.private_key,
    sign_hash: hash,
  });

  const forOutput = n => isSigned({hash, key: outputKey, signature: n});
  const forKey = n => isSigned({hash, key: internal.public_key, signature: n});

  equal(forOutput(keyPath.signature), true, 'Got a key path signature');
  equal(forKey(keyPath.signature), false, 'Got no internal key signature');
  equal(forOutput(untweaked.signature), false, 'Got no output signature');
  equal(forKey(untweaked.signature), true, 'Got an internal key signature');

  return end();
});
