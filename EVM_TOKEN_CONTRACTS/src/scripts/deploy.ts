const { ethers } = require("hardhat");
import { Network } from "../types";

// Define a single set of deployment arguments. Adjust as needed.
const deploymentArgs = ["Zeus Pepe", "ZPEPE", 5000, "0xf25C371B52f44D642b63E3F6b4AE2Ccf1B875E98"];
// Comment out or adjust the above line based on the contract you're deploying


const estimateDeploymentCost = async (contractName: string): Promise<void> => {
  const ContractFactory = await ethers.getContractFactory(contractName);

  // Get the signer's balance
  const signer = ContractFactory.signer;
  const balance = await signer.getBalance();
  console.log(
    `Current balance of signer (${signer.address}): ${ethers.utils.formatEther(
      balance
    )} ETH`
  );

  // Get a transaction object without sending it
  const transactionRequest = ContractFactory.getDeployTransaction(...deploymentArgs);

  // Estimate gas for the transaction
  const estimatedGas = await ethers.provider.estimateGas(transactionRequest);
  const gasPrice = await ethers.provider.getGasPrice();

  const totalCost = estimatedGas.mul(gasPrice);
  console.log(
    `Estimated deployment cost for ${contractName}: ${ethers.utils.formatEther(
      totalCost
    )} ETH`
  );
};

const deployContracts = async (contractToDeploy: string): Promise<void> => {
  const [owner] = await ethers.getSigners();
  console.log("Deployer && Owner && Moderator:", owner.address);
  const MyContract = await ethers.getContractFactory(contractToDeploy);

  // FOR NFT CONTRACTS, USE THIS CODE TO DEPLOY

  const contract = await MyContract.deploy(...deploymentArgs);

  // FOR VOTING CONTRACT, USE THIS CODE TO DEPLOY

  // const contract = await MyContract.deploy();

  console.log(
    `Contract ${contractToDeploy} deployed successfully on the provided network @ ${contract.address}`
  );
};

(async (): Promise<void> => {
  let contracts: string[] = [
    // "ZeusPepe721ASupplyVoting",
    // "LamboOpal721A",
    // "OkamiOpal721A",
    "ZeusPepe721A",
    // "SpartanDoge721A",
    // "ShibaaOpal721A",
    // "DeimosOpal721A"
  ];

  for (const contractName of contracts) {
    // await estimateDeploymentCost(contractName);
    await deployContracts(contractName);
  }
})()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
