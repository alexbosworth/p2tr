const crypto = require('node:crypto');
const {deepEqual} = require('node:assert').strict;
const {equal} = require('node:assert').strict;
const test = require('node:test');

const {pointFromScalar} = require('tiny-secp256k1');
const {verifySchnorr} = require('tiny-secp256k1');

const {controlBlock} = require('./../../');
const {hashForTree} = require('./../../');
const {leafHash} = require('./../../');
const {signHash} = require('./../../');
const {tweakHash} = require('./../../');
const {v1HashToSign} = require('./../../');
const {v1OutputScript} = require('./../../');
const vectors = require('./../fixtures/bip341_wallet_test_vectors');

const {alloc} = Buffer;
const bufferAsHex = buffer => buffer.toString('hex');
const entropyLength = 32;
const {from} = Buffer;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const {isArray} = Array;
const keyOf = script => script.slice('5120'.length);
const signHashPath = require.resolve('./../../keys/sign_hash');
const signLeafHashPath = require.resolve('./../../keys/sign_leaf_hash');
const xOnly = key => key.slice('02'.length);

// Load a method again so that it picks up the mocked random bytes
const reloaded = path => {
  delete require.cache[path];

  const method = require(path);

  delete require.cache[path];

  return method;
};

// Map a vector script tree to branches of scripts
const branchOf = tree => {
  if (isArray(tree)) {
    return tree.map(branchOf);
  }

  return {script: tree.script, version: tree.leafVersion};
};

// List the leaves of a vector script tree, ordered by their ids
const leavesOf = tree => {
  if (!tree) {
    return [];
  }

  if (isArray(tree)) {
    return tree.flatMap(leavesOf).sort((a, b) => a.id - b.id);
  }

  return [tree];
};

// The signature in a witness has a sighash byte for non-default sighashes
const flagFor = type => !type ? '' : type.toString(16).padStart(2, '0');

test('BIP 341 wallet test vectors are all present', (t, end) => {
  const [spending, ...others] = vectors.keyPathSpending;

  equal(vectors.version, 1, 'Got expected vectors version');
  equal(vectors.scriptPubKey.length, 7, 'Got all output script vectors');
  equal(others.length, 0, 'Got a single key path spending vector');
  equal(spending.inputSpending.length, 7, 'Got all input spending vectors');

  return end();
});

vectors.scriptPubKey.forEach(({expected, given, intermediary}, i) => {
  const tree = given.scriptTree;

  // A tree that is a single leaf is given as a leaf and not as an array
  const branches = !tree ? undefined : [branchOf(tree)];
  const leaves = leavesOf(tree);

  return test(`BIP 341 output script vector ${i}`, (t, end) => {
    const hashes = leaves.map(leaf => {
      return leafHash({script: leaf.script, version: leaf.leafVersion}).hash;
    });

    const root = !branches ? undefined : hashForTree({branches}).hash;

    const tweak = tweakHash({hash: root, public_key: given.internalPubkey});

    const output = v1OutputScript({
      hash: root,
      internal_key: given.internalPubkey,
    });

    const blocks = leaves.map(leaf => {
      const {block} = controlBlock({
        external_key: output.external_key,
        internal_key: given.internalPubkey,
        leaf_script: leaf.script,
        leaf_version: leaf.leafVersion,
        script_branches: branches,
      });

      return block;
    });

    deepEqual(hashes, intermediary.leafHashes || [], 'Got leaf hashes');
    equal(root || null, intermediary.merkleRoot, 'Got merkle root');
    equal(tweak.hash, intermediary.tweak, 'Got tweak');
    equal(xOnly(output.external_key), intermediary.tweakedPubkey, 'Got key');
    equal(output.script, expected.scriptPubKey, 'Got output script');
    deepEqual(blocks, expected.scriptPathControlBlocks || [], 'Got blocks');

    return end();
  });
});

vectors.keyPathSpending.forEach(({given, inputSpending}) => {
  const spends = given.utxosSpent.map(output => {
    return {script: output.scriptPubKey, tokens: output.amountSats};
  });

  return inputSpending.forEach(({expected, given: input, intermediary}) => {
    const vin = input.txinIndex;

    const key = keyOf(spends[vin].script);
    const [witness] = expected.witness;

    const args = {
      spends,
      vin,
      sighash: input.hashType,
      transaction: given.rawUnsignedTx,
    };

    const compressed = from(
      pointFromScalar(hexAsBuffer(input.internalPrivkey), true)
    );

    const signing = {
      hash: input.merkleRoot || undefined,
      private_key: input.internalPrivkey,
      public_key: bufferAsHex(compressed),
      sign_hash: intermediary.sigHash,
    };

    test(`BIP 341 key path spending vector input ${vin}`, (t, end) => {
      const {hash} = v1HashToSign(args);

      const tweak = tweakHash({
        hash: signing.hash,
        public_key: signing.public_key,
      });

      const tweaked = pointFromScalar(
        hexAsBuffer(intermediary.tweakedPrivkey),
        true
      );

      const {signature} = signHash(signing);

      const isValid = verifySchnorr(
        hexAsBuffer(hash),
        hexAsBuffer(key),
        hexAsBuffer(signature)
      );

      equal(hash, intermediary.sigHash, 'Got hash to sign');
      equal(xOnly(signing.public_key), intermediary.internalPubkey, 'Got key');
      equal(tweak.hash, intermediary.tweak, 'Got tweak');
      equal(xOnly(bufferAsHex(from(tweaked))), key, 'Got tweaked key');
      equal(isValid, true, 'Got a valid signature for the output key');

      return end();
    });

    test(`BIP 341 key path spending vector witness ${vin}`, (t, end) => {
      // The vector signatures are made with all zero auxiliary randomness
      t.mock.method(crypto, 'randomBytes', () => alloc(entropyLength));

      const {signature} = reloaded(signHashPath)(signing);

      // Signing directly with the tweaked key gives the same signature
      const direct = reloaded(signLeafHashPath)({
        private_key: intermediary.tweakedPrivkey,
        sign_hash: intermediary.sigHash,
      });

      const flag = flagFor(input.hashType);

      equal(`${signature}${flag}`, witness, 'Got the witness signature');
      equal(`${direct.signature}${flag}`, witness, 'Got direct signature');

      return end();
    });

    return;
  });
});
