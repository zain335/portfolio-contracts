import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PreSalePool } from "../target/types/pre_sale_pool";
import { createAccount, createMint, mintTo } from "@solana/spl-token";
import { PreSalePoolContextWallet, get_sol } from "./program/walletContext";
import nacl from "tweetnacl";
import { assert } from "chai";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("test-2", () => {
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
    let token0_mint = null;
    let token1_mint = null;
    let token2_mint = null;
    let token0_pmd_acc = null;
    let token1_pmd_acc = null;
    let token2_pmd_acc = null;
    let token0_user2_acc = null;
    let token1_user2_acc = null;
    let token2_user2_acc = null;

    let pool_idx = null;

    it("init_vars", async () => {

        pool_idx = (await ctx.rd_pools_count()).count;
        const pmd_pda = ctx.get_pool_metadata_pda(pool_idx);

        await get_sol(connection, user1.publicKey, 1e11);
        await get_sol(connection, user2.publicKey, 1e11);
        await get_sol(connection, pmd_pda, 1e9);

        token0_mint = await createMint(connection, user1, user1.publicKey, user1.publicKey, 9);
        token1_mint = await createMint(connection, user1, user1.publicKey, user1.publicKey, token1_decimals);
        token2_mint = await createMint(connection, user1, user1.publicKey, user1.publicKey, token2_decimals);

        token0_pmd_acc = await createAccount(connection, user1, token0_mint, pmd_pda, anchor.web3.Keypair.generate());
        token1_pmd_acc = await createAccount(connection, user1, token1_mint, pmd_pda, anchor.web3.Keypair.generate());
        token2_pmd_acc = await createAccount(connection, user1, token2_mint, pmd_pda, anchor.web3.Keypair.generate());
        token0_user2_acc = await createAccount(connection, user1, token0_mint, user2.publicKey, anchor.web3.Keypair.generate());
        token1_user2_acc = await createAccount(connection, user1, token1_mint, user2.publicKey, anchor.web3.Keypair.generate());
        token2_user2_acc = await createAccount(connection, user1, token2_mint, user2.publicKey, anchor.web3.Keypair.generate());

        await mintTo(connection, user1, token0_mint, token0_pmd_acc, user1, 1e15);
        await mintTo(connection, user1, token1_mint, token1_pmd_acc, user1, 1e15);
        await mintTo(connection, user1, token2_mint, token2_pmd_acc, user1, 1e15);
        await mintTo(connection, user1, token0_mint, token0_user2_acc, user1, 1e15);
        await mintTo(connection, user1, token1_mint, token1_user2_acc, user1, 1e15);
        await mintTo(connection, user1, token2_mint, token2_user2_acc, user1, 1e15);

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
        var tx2 = await ctx.fn_set_offered_token_data(pool_idx, token2_mint, token2_rate, token2_decimals, token2_pmd_acc, token2_user2_acc, user1.publicKey);        tx1.add(...(tx2.instructions));
        tx1.add(...(tx2.instructions))
        await provider.sendAndConfirm(tx1, [user1], {commitment: "confirmed"});
    })

    it("claim-tokens-before-end-time", async () => {
        // 1i2
        // user2 claims token2
        var amount = new anchor.BN(1e9);
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user2.publicKey,
            token0_user2_acc,
            amount,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    });

    it("buy_tokens", async () => {

        try {
            // buy using token1 and token2
            const max_amount = new anchor.BN("2000000000");
            const min_amount = new anchor.BN("0");
            var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey.toString()}::${max_amount}::${min_amount}::${pool_idx}`)), sig_signer.secretKey))
            var tx = await ctx.fn_buy_token_by_token_with_permission(
                pool_idx,
                user2.publicKey,
                max_amount,
                min_amount,
                signature,
                token1_mint,
                new anchor.BN("1000000"),
                token1_user2_acc,
                user2.publicKey
            )
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
            var tx = await ctx.fn_buy_token_by_token_with_permission(
                pool_idx,
                user2.publicKey,
                max_amount,
                min_amount,
                signature,
                token2_mint,
                new anchor.BN("1000000"),
                token2_user2_acc,
                user2.publicKey
            )
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {
            console.log(err);
        }
    })

    it("refund-tokens", async () => {

        // set to pool end time
        var unix_time = (Date.now() / 1000) | 0;
        var tx1 = await ctx.fn_set_open_time(pool_idx, new anchor.BN(unix_time - 1), user1.publicKey);
        var tx2 = await ctx.fn_set_close_time(pool_idx, new anchor.BN(unix_time + 1), user1.publicKey);
        tx1.add(...(tx2.instructions));
        await provider.sendAndConfirm(tx1, [user1], {commitment: "confirmed"});
        await sleep(2500);

        // user2 refunds token1
        var currency = token1_mint;
        var deadline = unix_time + 10;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${deadline}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_refund_tokens(
            pool_idx,
            user2.publicKey,
            token1_mint,
            new anchor.BN(deadline),
            signature,
            user2.publicKey
        )
        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    })

    it("claim-tokens", async () => {

        // 1i3,1i4,1ii1,1ii3,1ii5,1ii8,1ii10
        // user2 claims token2
        var amount = new anchor.BN(1e8);
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user2.publicKey,
            token0_user2_acc,
            amount,
            signature,
            user2.publicKey
        )
        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    });

    it("claim-refund-tokens", async () => {

        // user2 claims refund token1
        var currency = token1_mint;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_refund_tokens(
            pool_idx,
            user2.publicKey,
            token1_user2_acc,
            token1_mint,
            signature,
            user2.publicKey
        )
        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    })

    it("claim-tokens-partial-refund-complete", async () => {

        // 1i5
        // user2 claims token2
        var amount = new anchor.BN(2e8);
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user2.publicKey,
            token0_user2_acc,
            amount,
            signature,
            user2.publicKey
        )
        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    });

    it("claim-tokens-incorrect-pool", async () => {

        // 1ii2
        try {
            var amount = new anchor.BN(1e8);
            var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${10000}`)), sig_signer.secretKey));
            var tx = await ctx.fn_claim_tokens(
                10000,
                user2.publicKey,
                token0_user2_acc,
                amount,
                signature,
                user2.publicKey
            )
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    });

    it("claim-tokens-candidate-not-signer", async () => {

        // 1ii4
        var amount = new anchor.BN(1e8);
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user1.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user1.publicKey,
            token0_user2_acc,
            amount,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    });

    it("claim-tokens-token-account-incorrect-mint", async () => {

        // 1ii6
        var amount = new anchor.BN(1e8);
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user2.publicKey,
            token1_user2_acc,
            amount,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    });

    it("claim-tokens-amount-0", async () => {

        // 1ii7
        var amount = new anchor.BN(2e8); // 2e8 - 2e8 = 0
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user2.publicKey,
            token0_user2_acc,
            amount,
            signature,
            user2.publicKey
        )

        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    });

    it("claim-tokens-wrong-message-signed", async () => {

        // 1ii11
        var amount = new anchor.BN(3e8);
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`..${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user2.publicKey,
            token0_user2_acc,
            amount,
            signature,
            user2.publicKey
        )

        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    });

    it("claim-tokens-wrong-signer", async () => {

        // 1ii12
        var amount = new anchor.BN(3e8);
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), user1.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user2.publicKey,
            token0_user2_acc,
            amount,
            signature,
            user2.publicKey
        )

        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    });

    it("claim-tokens-amount-more-than-claimable", async () => {

        // 1ii9
        var amount = new anchor.BN(1e9+1);
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_tokens(
            pool_idx,
            user2.publicKey,
            token0_user2_acc,
            amount,
            signature,
            user2.publicKey
        )

        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    });

});

