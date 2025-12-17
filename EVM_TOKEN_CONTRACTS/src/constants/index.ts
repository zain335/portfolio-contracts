import { Network } from "../types";

export const GLOBALLY_ACTIVE_NETWORK: string = Network.POLYGON_AMOY;

export const PEPE_CONTRACT_NAME: string = "ZeusPepe721A";

export const DOGE_CONTRACT_NAME: string = "SpartanDoge721A";

export const LAMBO_CONTRACT_NAME: string = "Lambo";

export const SHIBAA_CONTRACT_NAME: string = "Shibaa";

export const OKAMI_CONTRACT_NAME: string = "Okami";

export const DEIMOS_CONTRACT_NAME: string = "Deimos";

export const OPTIMIZER_RUNS: number = 200;

export const SHOULD_ENABLE_OPTIMIZATION: boolean = true;

// Hardhat Stats:
// Optimized deployment (200 runs): 0.0048 HARD ETH, (1 run): 0.00476 HARD ETH (1k runs): 0.0052 HARD ETH
// Unoptimized deployment: 0.0081

// Optimized freeMint(): 21065 gas
// Unoptimized freeMint(): 21065 gas (same)
