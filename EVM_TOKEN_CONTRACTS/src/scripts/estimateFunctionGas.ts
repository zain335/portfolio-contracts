const abi = require("../../artifacts/src/contracts/ERC1155/ZeusPepe1155.sol/ZeusPepe1155.json").abi;

(async () => {
  const [deployer] = await ethers.getSigners();
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const contract = new ethers.Contract(contractAddress, abi, deployer);
  const gasEstimate = await contract.estimateGas.freeMint();

  console.log("Gas estimate:", gasEstimate.toString());
})();
