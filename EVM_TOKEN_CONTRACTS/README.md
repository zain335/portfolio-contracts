# Project Lambo - Contracts

## How to proceed - Step-by-Step Guide:

1. Compile contracts if working locally (via Hardhat)
2. Deploy (src/scripts/deploy.js)
3. Mint NFTs (src/scripts/mint.js)
4. Transfer (src/scripts/transfer.js)

## [ HARDHAT ] - How to Run?

To run the project on hardhat local dev blockchain, you should have complete local hardhat setup at first. For this, run `yarn` in the terminal and follow the steps mentioned below:

- **Step-01:** Run `npx hardhat node` in a separate terminal to run your local dev blockchain node provided by hardhat. Now, switch terminals.

- **Step-02:** Run `npx hardhat compile`, which will compile your smart contracts and generate their local artifacts folder for you.

- **Step-03:** Run `npx hardhat run <path/scriptName.js> --network <network-name>` to run that specific file. For example, run `yarn deploy --network hardhat` to deploy the smart contracts that you just compiled on the hardhat local dev blockchain.

## [ COMMANDS TO RUN SCRIPTS ]

yarn deploy --network <name>
yarn mint --network <name>
yarn batchMint --network <name>
yarn transfer --network <name>
yarn getNFTs --network <name>

See `package.json` > `scripts: { ... }` to understand these commands better.
