import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PreSalePool } from "../target/types/pre_sale_pool";
import { createAccount, createMint, mintTo } from "@solana/spl-token";
import { PreSalePoolContextWallet, get_sol } from "./program/walletContext";
import nacl from "tweetnacl";
import { assert } from "chai";
import { BLANK_ADDRESS } from "./program/constants";

describe("test-4", () => {
    // Configure the client to use the local cluster.
    anchor.setProvider(anchor.AnchorProvider.env());

    const program = anchor.workspace.PreSalePool as Program<PreSalePool>;
    const connection = anchor.AnchorProvider.env().connection;
    const provider = anchor.getProvider();
    const ctx = new PreSalePoolContextWallet(program, provider);

    console.log("PROGRAM ID: ", program.programId.toString());

    let user1 = anchor.web3.Keypair.generate();
    let user2 = anchor.web3.Keypair.generate();
    const sig_signer = anchor.web3.Keypair.generate();

    const token1_rate = new anchor.BN("1000000000");
    const token1_decimals = 6;
    const token2_rate = new anchor.BN("1000000000");
    const token2_decimals = 6;
    const native_rate = new anchor.BN("1000000000");
    const native_decimals = 9;
    let token0_mint = null;
    let token1_mint = null;
    let token0_pmd_acc = null;
    let token1_pmd_acc = null;
    let token0_user2_acc = null;
    let token1_user2_acc = null;

    let pool_idx = null;

    it("init_vars", async () => {

        pool_idx = (await ctx.rd_pools_count()).count;
        const pmd_pda = ctx.get_pool_metadata_pda(pool_idx);

        await get_sol(connection, user1.publicKey, 1e11);
        await get_sol(connection, user2.publicKey, 1e11);
        await get_sol(connection, pmd_pda, 1e9);

        token0_mint = await createMint(connection, user1, user1.publicKey, user1.publicKey, 9);
        token1_mint = await createMint(connection, user1, user1.publicKey, user1.publicKey, token1_decimals);

        token0_pmd_acc = await createAccount(connection, user1, token0_mint, pmd_pda, anchor.web3.Keypair.generate());
        token1_pmd_acc = await createAccount(connection, user1, token1_mint, pmd_pda, anchor.web3.Keypair.generate());
        token0_user2_acc = await createAccount(connection, user1, token0_mint, user2.publicKey, anchor.web3.Keypair.generate());
        token1_user2_acc = await createAccount(connection, user1, token1_mint, user2.publicKey, anchor.web3.Keypair.generate());

        await mintTo(connection, user1, token0_mint, token0_pmd_acc, user1, 1e15);
        await mintTo(connection, user1, token1_mint, token1_pmd_acc, user1, 1e15);
        await mintTo(connection, user1, token0_mint, token0_user2_acc, user1, 1e15);
        await mintTo(connection, user1, token1_mint, token1_user2_acc, user1, 1e15);

    })

    it("create-pool", async () => {

        // create pool
        var unix_time = (Date.now() / 1000) | 0;
        var tx = await ctx.fn_register_pool(
            token0_mint,
            token0_pmd_acc,
            new anchor.BN(10000),
            new anchor.BN(unix_time),
            sig_signer.publicKey,
            user1.publicKey
        );
        await provider.sendAndConfirm(tx, [user1], {commitment: "confirmed"});
    })

    it("add-currencies", async () => {
        // add currencies
        var tx1 = await ctx.fn_set_offered_token_data(pool_idx, token1_mint, token1_rate, token1_decimals, token1_pmd_acc, token1_user2_acc, user1.publicKey);
        var tx2 = await ctx.fn_set_offered_lamports_data(pool_idx, native_rate, native_decimals, user1.publicKey, user1.publicKey);
        tx1.add(...(tx2.instructions))
        await provider.sendAndConfirm(tx1, [user1], {commitment: "confirmed"});
    })

    it("update-offered-token-rate-bad-owner", async () => {
        var tx = await ctx.fn_set_offered_token_rate(pool_idx, token1_mint, new anchor.BN("734"), user2.publicKey);
        try {
            await provider.sendAndConfirm(tx, [user2]);
        } catch (err) { return; }
        assert(false, "should have thrown error");
    })

    it("update-offered-token-decimals-bad-owner", async () => {
        var tx = await ctx.fn_set_offered_token_decimals(pool_idx, token1_mint, 1, user2.publicKey);
        try {
            await provider.sendAndConfirm(tx, [user2]);
        } catch (err) { return; }
        assert(false, "should have thrown error");
    })

    it("update-offered-lamports-rate-bad-owner", async () => {
        var tx = await ctx.fn_set_offered_lamports_rate(pool_idx, new anchor.BN("734"), user2.publicKey);
        try {
            await provider.sendAndConfirm(tx, [user2]);
        } catch (err) { return; }
        assert(false, "should have thrown error");
    })

    it("update-offered-lamports-decimals-bad-owner", async () => {
        var tx = await ctx.fn_set_offered_lamports_decimals(pool_idx, 1, user2.publicKey);
        try {
            await provider.sendAndConfirm(tx, [user2]);
        } catch (err) { return; }
        assert(false, "should have thrown error");
    })

    it("update-offered-token-rate", async () => {
        var tx = await ctx.fn_set_offered_token_rate(pool_idx, token1_mint, new anchor.BN("734"), user1.publicKey);
        await provider.sendAndConfirm(tx, [user1]);
    })

    it("update-offered-token-decimals", async () => {
        var tx = await ctx.fn_set_offered_token_decimals(pool_idx, token1_mint, 1, user1.publicKey);
        await provider.sendAndConfirm(tx, [user1]);
    })

    it("update-offered-lamports-rate", async () => {
        var tx = await ctx.fn_set_offered_lamports_rate(pool_idx, new anchor.BN("734"), user1.publicKey);
        await provider.sendAndConfirm(tx, [user1]);
    })

    it("update-offered-lamports-decimals", async () => {
        var tx = await ctx.fn_set_offered_lamports_decimals(pool_idx, 1, user1.publicKey);
        await provider.sendAndConfirm(tx, [user1]);
    })

});

