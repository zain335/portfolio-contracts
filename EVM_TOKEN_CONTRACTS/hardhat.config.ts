import dotenv from "dotenv";
import { Network } from "./src/types";
import { OPTIMIZER_RUNS, SHOULD_ENABLE_OPTIMIZATION } from "./src/constants";

dotenv.config();

require("@nomiclabs/hardhat-ethers");
require("@nomicfoundation/hardhat-verify");
require("@nomiclabs/hardhat-waffle");

module.exports = {
  defaultNetwork: Network.SEPOLIA,
  paths: {
    sources: "./src/contracts",
    /*
      Change sources so that it looks like this: "./src/contracts"
    */
    tests: "./tests",
    cache: "./cache",
    artifacts: "./artifacts/",
  },
  solidity: {
    compilers: [
      {
        version: "0.8.25",
        settings: {
          optimizer: {
            enabled: SHOULD_ENABLE_OPTIMIZATION,
            runs: OPTIMIZER_RUNS,
            /* 
              Runs:
              Default: 200
              Min: 1
              Max: 4.2 billion = (2 ^ 32) - 1
            
              Runs determine for how many function calls a 
              contract function should be optimized. According
              to the docs: 
              > 01. Smaller value means cheap deployment but expensive function calls
              > 02. Larger value means expensive deployment but cheaper function calls

                From Solidity offical docs:
                https://ethereum.org/en/developers/tutorials/downsizing-contracts-to-fight-the-contract-size-limit/#:~:text=Consider%20a%20low%20run%20value%20in%20the%20optimizer,-You%20can%20also&text=The%20default%20value%20of%20200,running%20each%20function%20only%20once.
            */
          },
        },
      },
    ],
  },
  networks: {
    hardhat: {
      chainId: 1337,
      gasPrice: 100000000000, // 100 GWei
    },
    // imx: {
    //   url: process.env.IMX_RPC_URL,
    //   accounts: [process.env.PRIVATE_KEY_ETH],
    // },
    polygon: {
      url: process.env.API_URL_POLYGON,
      accounts: [`0x${process.env.PRIVATE_KEY_ETH}`],
    },
    polygon_mumbai: {
      url: process.env.API_URL,
      accounts: [`0x${process.env.PRIVATE_KEY_ETH}`],
    },
    polygon_amoy: {
      url: process.env.API_URL_AMOY,
      accounts: [`0x${process.env.PRIVATE_KEY_ETH}`],
    },
    sepolia: {
      url: process.env.API_URL_SEPOLIA,
      accounts: [`0x${process.env.PRIVATE_KEY_ETH}`],
    },
    ethereum_mainnet: {
      url: process.env.API_URL,
      accounts: [`0x${process.env.PRIVATE_KEY_ETH}`],
    },
    goerli: {
      url: process.env.API_URL_ETH,
      accounts: [`0x${process.env.PRIVATE_KEY_ETH}`],
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_KEY,
  },
};
