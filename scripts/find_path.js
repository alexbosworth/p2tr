/** Find a path to hash in a tree

  {
    hash: <Leaf Script Hash Hex String>
    tree: {
      hash: <Hash Hex String>
      left: {
        hash: <Hash Hex String>
      }
      right: {
        hash: <Hash Hex String>
      }
    }
  }

  @returns
  {
    hash: <Hash of Tree Hex Encoded String>
  }
*/
module.exports = ({hash, tree}) => {
  const searched = new Set();

  const pathIn = ({left, right}) => {
    const findPath = (a, b) => {
      if (!a) {
        return;
      }

      if (a.hash === hash) {
        return !!b ? [b.hash] : [];
      }

      // A branch shared in the tree that lacks the hash is searched once
      if (searched.has(a)) {
        return null;
      }

      const aPath = pathIn(a);

      if (!aPath.length) {
        searched.add(a);

        return null;
      }

      return !!b ? [b.hash].concat(aPath) : aPath;
    };

    return findPath(left, right) || findPath(right, left) || [];
  };

  return pathIn(tree);
};
