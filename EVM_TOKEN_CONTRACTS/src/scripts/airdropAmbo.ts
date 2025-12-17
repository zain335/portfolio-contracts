const { ethers } = require("hardhat");
import fs from "fs";
import { airDropAddresses } from "../constants/airDropAddress";
import { GLOBALLY_ACTIVE_NETWORK } from "../constants/index";
import { Network } from "../types";
require("dotenv").config();

let AMBO: string;
let SUCCESS_FILE = "Success.txt";
let FAILED_FILE = "Fail.txt";
const CONFIRMATION_COUNT = Number(process.env.CONFIRMATION_COUNT) || 4;
const DECIMAL = 10 ** 18;

console.log("GLOBALLY_ACTIVE_NETWORK:", GLOBALLY_ACTIVE_NETWORK);

if (GLOBALLY_ACTIVE_NETWORK === Network.HARDHAT) {
  AMBO = process.env.AMBO_HH;
} else if (GLOBALLY_ACTIVE_NETWORK === Network.POLYGON_AMOY) {
  AMBO = process.env.AMBO_AMOY;
} else if (GLOBALLY_ACTIVE_NETWORK === Network.POLYGON) {
  AMBO = process.env.AMBO_POLYGON;
} else if (GLOBALLY_ACTIVE_NETWORK === Network.SEPOLIA) {
  AMBO = process.env.AMBO_SEPOLIA;
} else {
  throw new Error("Unsupported network");
}

console.log("AMBO contract address:", AMBO);

const main = async () => {
  if (!AMBO) {
    throw new Error("AMBO contract address is not set");
  }
  await ariDropAmbo("AMBO", AMBO, 16, airDropAddresses);
};

const ariDropAmbo = async (
  contractName: string,
  deployedContractAddr: string,
  airdropAmount: number,
  airDropAddresses: string[]
) => {
  const [owner] = await ethers.getSigners();
  let contract = await ethers.getContractFactory(contractName);
  contract = contract.attach(deployedContractAddr);

  try {
    for (const receiver of airDropAddresses) {
      try {
        const txn = await contract
          .connect(owner)
          .transfer(receiver, ethers.utils.parseUnits(airdropAmount.toString(), 18));
        console.log(
          `Successfully airdrop ${airdropAmount} ${contractName} to ${receiver}!`
        );
        const receipt = await txn.wait(CONFIRMATION_COUNT); // 4 confirmations
        if (receipt.status === 1) {
          console.log(`Transaction successful for ${receiver}`);
          await appendToFile(SUCCESS_FILE, receiver);
        } else {
          console.error(
            `Transaction failed for ${receiver} (status: ${receipt.status})`
          );
          await appendToFile(FAILED_FILE, receiver);
        }
      } catch (error: any) {
        console.error(`Error transferring to ${receiver}:`, error.message);
        await appendToFile(FAILED_FILE, receiver);
      }
    }
  } catch (error) {
    console.error(error);
  }
};

const appendToFile = async (fileName: string, data: string) => {
  try {
    await fs.promises.appendFile(fileName, `${data}\n`);
  } catch (error) {
    console.error(`Error appending to file ${fileName}:`, error);
  }
};

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
