const crypto = require('node:crypto');
const {equal} = require('node:assert').strict;
const {join} = require('node:path');
const {readFileSync} = require('node:fs');
const test = require('node:test');

const hashHexLength = 64;
const hexAsBuffer = hex => Buffer.from(hex, 'hex');
const modulePath = require.resolve('./../../keys/sign_leaf_hash');
const vectorsPath = join(__dirname, './../fixtures/bip340_test_vectors.csv');

// Load the method again so that it picks up the mocked random bytes
const reloaded = () => {
  delete require.cache[modulePath];

  const method = require(modulePath);

  delete require.cache[modulePath];

  return method;
};

// The official BIP 340 test vectors, with a leading row of column names
const [, ...rows] = readFileSync(vectorsPath, 'utf8').trim().split('\n');

const vectors = rows.map(row => {
  const [index, privateKey, publicKey, aux, hash, signature] = row.split(',');

  return {aux, hash, index, signature, private_key: privateKey};
});

// Signing vectors have a private key, hashes to sign are always 32 bytes
const signing = vectors.filter(vector => {
  return !!vector.private_key && vector.hash.length === hashHexLength;
});

test('BIP 340 has signing vectors for hashes', (t, end) => {
  equal(vectors.length, 19, 'Got all of the test vectors');
  equal(signing.length, 4, 'Got the signing vectors for hashes');

  return end();
});

signing.forEach(vector => {
  return test(`BIP 340 signing vector ${vector.index}`, (t, end) => {
    // Use the auxiliary randomness of the vector to get its exact signature
    t.mock.method(crypto, 'randomBytes', () => hexAsBuffer(vector.aux));

    const {signature} = reloaded()({
      private_key: vector.private_key,
      sign_hash: vector.hash,
    });

    equal(signature.toUpperCase(), vector.signature, 'Got vector signature');

    return end();
  });
});
