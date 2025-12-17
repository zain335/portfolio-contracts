import * as anchor from "@coral-xyz/anchor"
import { PublicKey } from "@solana/web3.js";
import crypto from 'crypto';
import {TOKEN_PROGRAM_ID, SPL_ASSOCIATED_TOKEN_ACCOUNT_PROGRAM_ID, BLANK_ADDRESS} from "./constants";
import { PreSalePool } from "../../target/types/pre_sale_pool";

export class PreSalePoolContextWallet {
    public program: anchor.Program<PreSalePool>;
    public provider: anchor.Provider;

    constructor(
        program: anchor.Program<PreSalePool>,
        provider: anchor.Provider
    ) {
        this.program = program;
        this.provider = provider;
    }

    async rd_pools_count() {
        return await this.program.account.poolsCount.fetch(this.get_pools_count_pda());
    }

    async rd_pool_metadata(idx: number) {
        return await this.program.account.poolMetadata.fetch(this.get_pool_metadata_pda(idx));
    }

    async rd_offered_currency(pool_idx: number, offered_currency: PublicKey) {
        return await this.program.account.offeredCurrency.fetch(this.get_offered_currency_pda(pool_idx, offered_currency));
    }

    async rd_user_purchased(pool_idx: number, user: PublicKey) {
        return await this.program.account.userPurchased.fetch(this.get_user_purchased_pda(pool_idx, user));
    }

    async rd_user_by_currency(pool_idx: number, user: PublicKey, currency: PublicKey) {
        return await this.program.account.userByCurrency.fetch(this.get_user_by_currency_pda(pool_idx, user, currency));
    }

    async rd_refund_currency(pool_index: number, currency: PublicKey) {
        return await this.program.account.refundCurrency.fetch(this.get_refund_currency_pda(pool_index, currency));
    }

    async rd_user_claimed(pool_index: number, candidate: PublicKey) {
        return await this.program.account.userClaimed.fetch(this.get_user_claimed_pda(pool_index, candidate));
    }

    async fn_initialize(__user__: PublicKey | null = null) {
        return await this.program.methods
        .initialize()
        .accounts({
            poolsCount: this.get_pools_count_pda(),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_register_pool(
        tokenMint: PublicKey,
        tokenAccount: PublicKey,
        duration: anchor.BN,
        openTime: anchor.BN,
        signer: PublicKey,
        __user__: PublicKey | null = null
    ) {
        const idx = (await this.rd_pools_count()).count;
        return await this.program.methods
        .registerPool(
            tokenMint,
            tokenAccount,
            duration,
            openTime,
            signer
        )
        .accounts({
            poolsCount: this.get_pools_count_pda(),
            poolMetadata: this.get_pool_metadata_pda(idx),
            user: __user__ ?? this.provider.publicKey,
            sellTokenAccount: tokenAccount,
            sellTokenMint: tokenMint
        })
        .signers([])
        .transaction();
    }

    async fn_set_offered_lamports_rate(
        pool_index: number,
        rate: anchor.BN,
        __user__: PublicKey | null = null
    ) {
        return await this.program.methods
        .setOfferedLamportsRate(
            pool_index,
            rate
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            offeredCurrency: this.get_offered_currency_pda(pool_index, BLANK_ADDRESS),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_set_offered_lamports_decimals(
        pool_index: number,
        decimals: number,
        __user__: PublicKey | null = null
    ) {
        return await this.program.methods
        .setOfferedLamportsDecimals(
            pool_index,
            decimals,
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            offeredCurrency: this.get_offered_currency_pda(pool_index, BLANK_ADDRESS),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_set_offered_lamports_data(
        pool_index: number,
        rate: anchor.BN,
        decimals: number,
        funding_account: PublicKey,
        __user__: PublicKey | null = null
    ) {
        return await this.program.methods
        .setOfferedLamportsData(
            pool_index,
            rate,
            decimals,
            funding_account,
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            offeredCurrency: this.get_offered_currency_pda(pool_index, BLANK_ADDRESS),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_set_offered_token_rate(
        pool_index: number,
        token_mint: PublicKey,
        rate: anchor.BN,
        __user__: PublicKey | null = null
    ) {
        return await this.program.methods
        .setOfferedTokenRate(
            pool_index,
            token_mint,
            rate
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            offeredCurrency: this.get_offered_currency_pda(pool_index, token_mint),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_set_offered_token_decimals(
        pool_index: number,
        token_mint: PublicKey,
        decimals: number,
        __user__: PublicKey | null = null
    ) {
        return await this.program.methods
        .setOfferedTokenDecimals(
            pool_index,
            token_mint,
            decimals
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            offeredCurrency: this.get_offered_currency_pda(pool_index, token_mint),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_set_offered_token_data(
        pool_index: number,
        token_mint: PublicKey,
        rate: anchor.BN,
        decimals: number,
        account: PublicKey,
        funding_account: PublicKey,
        __user__: PublicKey | null = null
    ) {
        return await this.program.methods
        .setOfferedTokenData(
            pool_index,
            token_mint,
            rate,
            decimals,
            account,
            funding_account,
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            offeredCurrency: this.get_offered_currency_pda(pool_index, token_mint),
            fundingTokenAccount: funding_account,
            offeredTokenAccount: account,
            offeredTokenMint: token_mint,
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_transfer_pool_ownership(pool_index: number, new_owner: PublicKey, __user__: PublicKey | null = null) {
        return await this.program.methods
        .transferPoolOwnership(
            pool_index,
            new_owner
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_set_new_signer(pool_index: number, new_signer: PublicKey, __user__: PublicKey | null = null) {
        return await this.program.methods
        .setNewSigner(
            pool_index,
            new_signer
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_set_close_time(pool_index: number, close_time: anchor.BN, __user__: PublicKey | null = null) {
        return await this.program.methods
        .setCloseTime(
            pool_index,
            close_time
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_set_open_time(pool_index: number, open_time: anchor.BN, __user__: PublicKey | null = null) {
        return await this.program.methods
        .setOpenTime(
            pool_index,
            open_time
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            user: __user__ ?? this.provider.publicKey
        })
        .signers([])
        .transaction();
    }

    async fn_change_sale_token(pool_index: number, token_mint: PublicKey, token_account: PublicKey, __user__: PublicKey | null = null) {
        return await this.program.methods
        .changeSaleToken(
            pool_index,
            token_mint,
            token_account
        )
        .accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_index),
            user: __user__ ?? this.provider.publicKey,
            sellTokenAccount: token_account,
            sellTokenMint: token_mint
        })
        .signers([])
        .transaction();
    }

    async fn_buy_token_by_sol_with_permission(
        pool_index: number,
        candidate: PublicKey,
        max_amount: anchor.BN,
        min_amount: anchor.BN,
        signature: number[],
        lamport_amount: anchor.BN,
        __user__: PublicKey | null = null
    ) {
        const pool_metadata = await this.rd_pool_metadata(pool_index);
        const offered_currency = await this.rd_offered_currency(pool_index, BLANK_ADDRESS);
        const message = `${candidate.toString()}::${max_amount}::${min_amount}::${pool_index}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));
        const tx = new anchor.web3.Transaction({});
        tx.add(
            anchor.web3.Ed25519Program.createInstructionWithPublicKey({
                publicKey: pool_metadata.signer.toBytes(),
                message: messageBytes,
                signature: new Uint8Array(signature)
            })
        ).add(
            await this.program.methods
            .buyTokenBySolWithPermission(
                pool_index,
                candidate,
                max_amount,
                min_amount,
                signature,
                lamport_amount
            ).accounts({
                // currencyRaised: this.get_currency_raised_pda(pool_index, BLANK_ADDRESS),
                fundingWallet: offered_currency.fundingAccount,
                userByCurrency: this.get_user_by_currency_pda(pool_index, candidate, BLANK_ADDRESS),
                offeredCurrency: this.get_offered_currency_pda(pool_index, BLANK_ADDRESS),
                poolMetadata: this.get_pool_metadata_pda(pool_index),
                tokenMint: pool_metadata.tokenMint,
                tokenAccount: pool_metadata.tokenAccount,
                user: __user__ ?? this.provider.publicKey,
                userPurchased: this.get_user_purchased_pda(pool_index, candidate),
                systemProgram: anchor.web3.SystemProgram.programId,
                ixSysvar: anchor.web3.SYSVAR_INSTRUCTIONS_PUBKEY
            }).signers([]).instruction()
        ).add(
            anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 })
        )
        return tx;
    }

    async fn_buy_token_by_token_with_permission(
        pool_index: number,
        candidate: PublicKey,
        max_amount: anchor.BN,
        min_amount: anchor.BN,
        signature: number[],
        token: PublicKey,
        tokenAmount: anchor.BN,
        tokenFromAccount: PublicKey,
        __user__: PublicKey | null = null
    ) {
        const pool_metadata = await this.rd_pool_metadata(pool_index);
        const offered_currency = await this.rd_offered_currency(pool_index, token);
        const message = `${candidate.toString()}::${max_amount}::${min_amount}::${pool_index}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));
        const tx = new anchor.web3.Transaction({});
        tx.add(
            anchor.web3.Ed25519Program.createInstructionWithPublicKey({
                publicKey: pool_metadata.signer.toBytes(),
                message: messageBytes,
                signature: new Uint8Array(signature)
            })
        ).add(
            await this.program.methods
            .buyTokenByTokenWithPermission(
                pool_index,
                candidate,
                max_amount,
                min_amount,
                signature,
                token,
                tokenAmount,
                tokenFromAccount
            ).accounts({
                sellTokenAccount: pool_metadata.tokenAccount,
                buyTokenMint: token,
                tokenFromAccount: tokenFromAccount,
                tokenToAccount: offered_currency.fundingAccount,
                tokenProgram: TOKEN_PROGRAM_ID,
                // currencyRaised: this.get_currency_raised_pda(pool_index, token),
                userByCurrency: this.get_user_by_currency_pda(pool_index, candidate, token),
                offeredCurrency: this.get_offered_currency_pda(pool_index, token),
                poolMetadata: this.get_pool_metadata_pda(pool_index),
                user: __user__ ?? this.provider.publicKey,
                userPurchased: this.get_user_purchased_pda(pool_index, candidate),
                systemProgram: anchor.web3.SystemProgram.programId,
                ixSysvar: anchor.web3.SYSVAR_INSTRUCTIONS_PUBKEY
            }).signers([]).instruction()
        )
        return tx;
    }

    async fn_refund_remaining_tokens(
        pool_idx: number,
        wallet: PublicKey,
        __user__: PublicKey | null = null
    ) {
        const pool_md = await this.rd_pool_metadata(pool_idx);
        return await this.program.methods
        .refundRemainingTokens(
            pool_idx,
            wallet
        ).accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_idx),
            sellTokenAccount: pool_md.tokenAccount,
            sellTokenMint: pool_md.tokenMint,
            tokenProgram: TOKEN_PROGRAM_ID,
            user: __user__ ?? this.provider.publicKey,
            wallet: wallet
        }).signers([]).transaction();
    }

    async fn_refund_remaining_token_currency(
        pool_idx: number,
        currency: PublicKey,
        wallet: PublicKey,
        __user__: PublicKey | null = null
    ) {
        const oc = await this.rd_offered_currency(pool_idx, currency);
        return await this.program.methods
        .refundRemainingTokenCurrency(
            pool_idx,
            currency,
            wallet
        ).accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_idx),
            offeredCurrency: this.get_offered_currency_pda(pool_idx, currency),
            offeredCurrencyAccount: oc.account,
            offeredCurrencyMint: currency,
            tokenProgram: TOKEN_PROGRAM_ID,
            user: __user__ ?? this.provider.publicKey,
            wallet: wallet
        }).signers([]).transaction();
    }

    async fn_refund_remaining_native_currency(
        pool_idx: number,
        wallet: PublicKey,
        __user__: PublicKey | null = null
    ) {
        return await this.program.methods
        .refundRemainingNativeCurrency(
            pool_idx,
            wallet
        ).accounts({
            poolMetadata: this.get_pool_metadata_pda(pool_idx),
            user: __user__ ?? this.provider.publicKey,
            wallet: wallet
        }).signers([]).transaction();
    }

    async fn_claim_tokens(
        pool_index: number,
        candidate: PublicKey,
        token_account: PublicKey,
        amount: anchor.BN,
        signature: number[],
        __user__: PublicKey | null = null
    ) {
        const pool_metadata = await this.rd_pool_metadata(pool_index);
        const message = `${candidate}::${amount}::${pool_index}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));
        const tx = new anchor.web3.Transaction({});
        tx.add(
            anchor.web3.Ed25519Program.createInstructionWithPublicKey({
                publicKey: pool_metadata.signer.toBytes(),
                message: messageBytes,
                signature: new Uint8Array(signature)
            })
        ).add(
            await this.program.methods
            .claimTokens(
                pool_index,
                candidate,
                token_account,
                amount,
                signature
            ).accounts({
                candidateTokenAccount: token_account,
                poolMetadata: this.get_pool_metadata_pda(pool_index),
                sellTokenAccount: pool_metadata.tokenAccount,
                sellTokenMint: pool_metadata.tokenMint,
                user: __user__ ?? this.provider.publicKey,
                userClaimed: this.get_user_claimed_pda(pool_index, candidate),
                userPurchased: this.get_user_purchased_pda(pool_index, candidate),
                tokenProgram: TOKEN_PROGRAM_ID,
                systemProgram: anchor.web3.SystemProgram.programId,
                ixSysvar: anchor.web3.SYSVAR_INSTRUCTIONS_PUBKEY
            }).signers([]).instruction()
        ).add(
            anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 })
        )
        return tx;
    }

    async fn_refund_tokens(
        pool_index: number,
        candidate: PublicKey,
        currency: PublicKey,
        deadline: anchor.BN,
        signature: number[],
        __user__: PublicKey | null = null
    ) {
        const pool_metadata = await this.rd_pool_metadata(pool_index);
        const message = `${candidate}::${currency}::${deadline}::${pool_index}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));
        const tx = new anchor.web3.Transaction({});
        tx.add(
            anchor.web3.Ed25519Program.createInstructionWithPublicKey({
                publicKey: pool_metadata.signer.toBytes(),
                message: messageBytes,
                signature: new Uint8Array(signature)
            })
        ).add(
            await this.program.methods
            .refundTokens(
                pool_index,
                candidate,
                currency,
                deadline,
                signature
            ).accounts({
                poolMetadata: this.get_pool_metadata_pda(pool_index),
                offeredCurrency: this.get_offered_currency_pda(pool_index, currency),
                refundCurrency: this.get_refund_currency_pda(pool_index, currency),
                userByCurrency: this.get_user_by_currency_pda(pool_index, candidate, currency),
                user: __user__ ?? this.provider.publicKey,
                userClaimed: this.get_user_claimed_pda(pool_index, candidate),
                userPurchased: this.get_user_purchased_pda(pool_index, candidate),
                systemProgram: anchor.web3.SystemProgram.programId,
                ixSysvar: anchor.web3.SYSVAR_INSTRUCTIONS_PUBKEY,
            }).signers([]).instruction()
        ).add(
            anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 })
        )
        return tx;
    }

    async fn_claim_refund_tokens(
        pool_index: number,
        candidate: PublicKey,
        token_account: PublicKey,
        currency: PublicKey,
        signature: number[],
        __user__: PublicKey | null = null
    ) {
        const pool_metadata = await this.rd_pool_metadata(pool_index);
        const offered_currency = await this.rd_offered_currency(pool_index, currency);
        const message = `${candidate}::${currency}::${pool_index}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));
        const tx = new anchor.web3.Transaction({});
        tx.add(
            anchor.web3.Ed25519Program.createInstructionWithPublicKey({
                publicKey: pool_metadata.signer.toBytes(),
                message: messageBytes,
                signature: new Uint8Array(signature)
            })
        ).add(
            await this.program.methods
            .claimRefundTokens(
                pool_index,
                candidate,
                token_account,
                currency,
                signature
            ).accounts({
                poolMetadata: this.get_pool_metadata_pda(pool_index),
                refundCurrency: this.get_refund_currency_pda(pool_index, currency),
                userByCurrency: this.get_user_by_currency_pda(pool_index, candidate, currency),
                candidateTokenAccount: token_account,
                offeredCurrency: this.get_offered_currency_pda(pool_index, currency),
                offeredCurrencyAccount: offered_currency.account,
                offeredCurrencyMint: currency,
                tokenProgram: TOKEN_PROGRAM_ID,
                user: __user__ ?? this.provider.publicKey,
                ixSysvar: anchor.web3.SYSVAR_INSTRUCTIONS_PUBKEY,
            }).signers([]).instruction()
        ).add(
            anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 })
        )
        return tx;
    }

    async fn_claim_refund_native(
        pool_index: number,
        candidate: PublicKey,
        signature: number[],
        __user__: PublicKey | null = null
    ) {
        const currency = BLANK_ADDRESS;
        const pool_metadata = await this.rd_pool_metadata(pool_index);
        const message = `${candidate}::${currency}::${pool_index}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));
        const tx = new anchor.web3.Transaction({});
        tx.add(
            anchor.web3.Ed25519Program.createInstructionWithPublicKey({
                publicKey: pool_metadata.signer.toBytes(),
                message: messageBytes,
                signature: new Uint8Array(signature)
            })
        ).add(
            await this.program.methods
            .claimRefundNative(
                pool_index,
                candidate,
                signature
            ).accounts({
                poolMetadata: this.get_pool_metadata_pda(pool_index),
                refundCurrency: this.get_refund_currency_pda(pool_index, currency),
                userByCurrency: this.get_user_by_currency_pda(pool_index, candidate, currency),
                offeredCurrency: this.get_offered_currency_pda(pool_index, currency),
                user: __user__ ?? this.provider.publicKey,
                ixSysvar: anchor.web3.SYSVAR_INSTRUCTIONS_PUBKEY,
            }).signers([]).instruction()
        ).add(
            anchor.web3.ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 })
        )
        return tx;
    }

    get_refund_currency_pda(pool_index: number, currency: PublicKey) {
        return this.get_pda_with_seed(
            [this.get_seed("POOL::DATA::", pool_index.toString(), "::REFUND_CURRENCY::", currency.toString())]
        );
    }

    get_user_purchased_pda(pool_index: number, user: PublicKey) {
        return this.get_pda_with_seed(
            [this.get_seed("POOL::DATA::", pool_index.toString(), "::USER_PURCHASED::", user.toString())]
        );
    }

    get_user_by_currency_pda(pool_index: number, user: PublicKey, currency: PublicKey) {
        return this.get_pda_with_seed(
            [this.get_seed("POOL::DATA::", pool_index.toString(), "::USER_BY_CURRENCY::", user.toString(), "::", currency.toString())]
        );
    }

    get_user_claimed_pda(pool_index: number, candidate: PublicKey) {
        return this.get_pda_with_seed(
            [this.get_seed("POOL::DATA::", pool_index.toString(), "::USER_CLAIMED::", candidate.toString())]
        );
    }

    get_pools_count_pda() {
        return this.get_pda_with_seed(
            [this.get_seed("POOLS::COUNT")]
        );
    }

    get_seed(...args: string[]) {
        let s = "";
        for(let i = 0; i < args.length; i++) {
            s += args[i];
        }
        let hexString = crypto.createHash('sha256').update(s, 'utf8').digest('hex');
        return Buffer.from(hexString, 'hex');
    }

    get_pool_metadata_pda (index: Number) {
        const [metadataPda] = anchor.web3.PublicKey.findProgramAddressSync(
            [this.get_seed("POOL::METADATA::", String(index))],
            this.program.programId
        );
        return metadataPda;
    }

    get_offered_currency_pda(pool_index: number, currency: PublicKey) {
        return this.get_pda_with_seed(
            [this.get_seed("POOL::DATA::", pool_index.toString() ,"::OFFERED_CURRENCY::", currency.toString())]
        );
    }

    get_pda_with_seed (seed: any) {
        const [pda] = anchor.web3.PublicKey.findProgramAddressSync(
            seed,
            this.program.programId
        );
        return pda
    }

}

export function find_associated_token_address(walletAddress: PublicKey, tokenMintAddress: PublicKey) {
    return PublicKey.findProgramAddressSync(
        [
            walletAddress.toBuffer(),
            TOKEN_PROGRAM_ID.toBuffer(),
            tokenMintAddress.toBuffer(),
        ],
        SPL_ASSOCIATED_TOKEN_ACCOUNT_PROGRAM_ID
    )[0];
}

export async function get_sol(connection: anchor.web3.Connection, account: PublicKey, sol: number) {
    await connection.confirmTransaction(await connection.requestAirdrop(account, sol));
}