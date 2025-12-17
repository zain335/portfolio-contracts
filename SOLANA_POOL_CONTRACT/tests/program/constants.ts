import { PublicKey } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";

const SPL_ASSOCIATED_TOKEN_ACCOUNT_PROGRAM_ID = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')
const BLANK_ADDRESS = new PublicKey("11111111111111111111111111111111");
const PROGRAM_ID = new PublicKey(
    `8ZYgDvjS488UEf7FgGdP4fXYhNFXAzp8nBVo9crysHBx`
)

export {
    TOKEN_PROGRAM_ID,
    SPL_ASSOCIATED_TOKEN_ACCOUNT_PROGRAM_ID,
    BLANK_ADDRESS,
    PROGRAM_ID
};