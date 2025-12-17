const { ethers } = require("hardhat");
const deploymentArgs = ["1", "1"];

const deployContract = async (contractToDeploy: string): Promise<void> => {
  const [owner] = await ethers.getSigners();
  console.log("Deployer && Owner && Moderator:", owner.address);
  const MyContract = await ethers.getContractFactory(contractToDeploy);

  const contract = await MyContract.deploy(...deploymentArgs);

  console.log(
    `Contract ${contractToDeploy} deployed successfully on the provided network @ ${contract.address}`
  );
};

deployContract("WagerManager");
