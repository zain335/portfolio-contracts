import { z } from "zod";

const envVariables = z.object({
  API_URL: z.string(),
  ALCHEMY_API_KEY: z.string(),
  API_URL_ETH: z.string(),
  PRIVATE_KEY_ETH: z.string(),
  PRIVATE_KEY: z.string(),
  LAMBO_HARDHAT: z.string(),
  OKAMI_HARDHAT: z.string(),
  SHIBAA_HARDHAT: z.string(),
  DEIMOS_HARDHAT: z.string(),
  LAMBO: z.string(),
  SHIBAA: z.string(),
  OKAMI: z.string(),
  DEIMOS: z.string(),
  ZEUS: z.string(),
  DOGE: z.string(),
  PEPE_MUMBAI: z.string(),
  DOGE_MUMBAI: z.string(),
  PEPE_GOERLI: z.string(),
  DOGE_GOERLI: z.string(),
  LAMBO_GOERLI: z.string(),
  SHIBAA_GOERLI: z.string(),
  OKAMI_GOERLI: z.string(),
  DEIMOS_GOERLI: z.string(),
  ZEUS_GOERLI: z.string(),
  AMBO_SEPOLIA: z.string(),
  AMBO_HH: z.string(),
  AMBO_AMOY: z.string(),
  AMBO_POLYGON: z.string(),
  FROM_ADDRESS_IN_TRANSFER_SCRIPT: z.string(),
  TO_ADDRESS_IN_TRANSFER_SCRIPT: z.string(),
  TO_ADDRESS_IN_MINTING_SCRIPT: z.string(),
  ETHERSCAN_KEY: z.string(),
  CONFIRMATION_COUNT: z.string(),
  IM_ZKEVM_TEST_RPC_URL: z.string(),
  API_URL_AMOY: z.string(),
  API_URL_POLYGON: z.string(),
  IMX_RPC_URL: z.string(),
});

try {
  envVariables.parse(process.env);
} catch (error) {
  console.log(error);
}

declare global {
  namespace NodeJS {
    interface ProcessEnv extends z.infer<typeof envVariables> {}
  }
}
