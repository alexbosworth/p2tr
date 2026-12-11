const branchHash = require('./branch_hash');
const leafHash = require('./leaf_hash');

const {isArray} = Array;
const leafHeight = 0;
const levelDepth = 1;
const {max} = Math;
const maxDepth = 128;
const pairLength = 2;
const rootDepth = 0;
const singleLength = 1;

/** Derive a tree of hashes for a tree of scripts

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
    [left]: <Left Branch Tree Object>
    [right]: <Right Branch Tree Object>
  }
*/
module.exports = ({branches}) => {
  if (!isArray(branches)) {
    throw new Error('ExpectedArrayOfBranchesToDeriveScriptTree');
  }

  const derived = new Map();

  const treeOf = (branch, depth) => {
    const unwrapped = new Set();
    let node = branch;

    // Arrays with a single element are equivalent to the element itself
    while (isArray(node) && node.length === singleLength) {
      // An array that contains itself never unwraps to a script
      if (unwrapped.has(node)) {
        throw new Error('ExpectedAcyclicBranchesToDeriveScriptTree');
      }

      unwrapped.add(node);

      [node] = node;
    }

    // Control blocks cannot prove scripts deeper than the maximum depth
    if (depth > maxDepth) {
      throw new Error('ExpectedTreeDepthWithinLimitToDeriveScriptTree');
    }

    // Exit early when arrived at a single child
    if (!isArray(node)) {
      return {height: leafHeight, tree: {hash: leafHash(node).hash}};
    }

    const known = derived.get(node);

    // A shared branch can be within the depth limit at one level only
    if (!!known && depth + known.height > maxDepth) {
      throw new Error('ExpectedTreeDepthWithinLimitToDeriveScriptTree');
    }

    // Branches that are shared in the tree are only derived a single time
    if (!!known) {
      return known;
    }

    if (!node.length) {
      throw new Error('ExpectedBranchesInTreeLevelToDeriveScriptTree');
    }

    // Tree levels are pairs, deeper trees are given as nested branches
    if (node.length > pairLength) {
      throw new Error('ExpectedMaximumOfTwoBranchesToDeriveScriptTree');
    }

    const [left, right] = node.map(n => treeOf(n, depth + levelDepth));

    // Join the left and right together into a branch
    const {hash} = branchHash({hashes: [left, right].map(n => n.tree.hash)});

    const subtree = {
      height: max(left.height, right.height) + levelDepth,
      tree: {hash, left: left.tree, right: right.tree},
    };

    derived.set(node, subtree);

    return subtree;
  };

  return treeOf(branches, rootDepth).tree;
};
