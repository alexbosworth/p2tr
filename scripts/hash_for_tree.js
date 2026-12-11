const scriptTree = require('./script_tree');

/** Hash a tree of scripts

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
*/
module.exports = ({branches} = {}) => {
  return {hash: scriptTree({branches}).hash};
};
