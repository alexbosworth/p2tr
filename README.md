# P2TR

Utility methods for working with Pay to Taproot outputs

## Methods

### `controlBlock`

Assemble a control block for a leaf script spend

External key is expected to be the output key of the internal key and tree

Script branches are expected to be scripts or arrays of one or two branches

    {
      external_key: <External Compressed Public Key Hex String>
      [internal_key]: <Internal Public Key Hex String>
      leaf_script: <Leaf Script Hex String>
      [leaf_version]: <Leaf Script Version Number>
      script_branches: <Script Branches Object>
    }

    @throws
    <Error>

    @returns
    {
      block: <Control Block Hex String>
    }

### `hashForTree`

Hash a tree of scripts

Branches are expected to be scripts or arrays of one or two branches

    {
      branches: [{
        script: <Hex Encoded Script String>
        [version]: <Leaf Version Number>
      }]
    }

    @throws
    <Error>

    @returns
    {
      hash: <Hash of Tree Hex Encoded String>
    }

### `leafHash`

Hash for leaf script

Leaf versions are expected to be even and not 80, the annex tag

    {
      script: <Script Hex String>
      [version]: <Leaf Version Number>
    }

    @throws
    <Error>

    @returns
    {
      hash: <Hash Hex String>
    }

### `signHash`

Sign with a tweaked private key

Public keys are expected to match the private key, compressed or x-only

The hash to sign is expected to be from v1HashToSign with no leaf script

Signatures exclude the sighash byte, append it for non-default sighashes

    {
      [hash]: <Tweak Hash Hex String>
      private_key: <Internal Private Key Hex String>
      public_key: <Internal Public Key Hex String>
      sign_hash: <Hash to Sign Hex String>
    }

    @throws
    <Error>

    @returns
    {
      signature: <Signature Hex String>
    }

### `signLeafHash`

Sign for a script path spend with the private key of a leaf script key

The hash to sign is expected to be from v1HashToSign with the leaf script

The private key is expected as is, not tweaked or negated for key parity

Signatures exclude the sighash byte, append it for non-default sighashes

    {
      private_key: <Leaf Script Key Private Key Hex String>
      sign_hash: <Script Path Spend Hash to Sign Hex String>
    }

    @throws
    <Error>

    @returns
    {
      signature: <Signature Hex String>
    }

### `tweakHash`

Tweak hash

Public keys are expected to be compressed or x-only

    {
      [hash]: <Hash Hex String>
      public_key: <Public Key Hex String>
    }

    @throws
    <Error>

    @returns
    {
      hash: <Tagged Tweak Hash Hex String>
    }

### `v1HashToSign`

Calculate the v1 transaction hash to sign

Spends are the previous outputs being spent, in transaction input order

A spend is expected for every input, including with SIGHASH_ANYONECANPAY

A leaf is only expected when signing for a script path spend

Leaf scripts that use OP_CODESEPARATOR are not supported

    {
      [annex]: <Annex With Leading Annex Byte Hex String>
      [leaf]: {
        script: <Spending Leaf Script Hex String>
        [version]: <Spending Leaf Script Version Number>
      }
      [sighash]: <Signature Hash Type Number>
      spends: [{
        script: <Spending Output Script Hex String>
        tokens: <Spending Output Tokens Number>
      }]
      transaction: <Raw Transaction Hex String>
      vin: <Signing Transaction Input Index Number>
    }

    @throws
    <Error>

    @returns
    {
      hash: <Hash to Sign Hex String>
    }

### `v1OutputScript`

Create a SegWit V1 Output Script

The internal key is expected to be compressed or x-only

    {
      [hash]: <Hash Hex String>
      internal_key: <Internal Public Key Hex String>
    }

    @throws
    <Error>

    @returns
    {
      external_key: <External Public Key Hex String>
      script: <Output Script Hex String>
    }
