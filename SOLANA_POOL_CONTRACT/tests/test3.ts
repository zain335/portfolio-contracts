import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PreSalePool } from "../target/types/pre_sale_pool";
import { createAccount, createMint, mintTo } from "@solana/spl-token";
import { PreSalePoolContextWallet, get_sol } from "./program/walletContext";
import nacl from "tweetnacl";
import { assert } from "chai";
import { BLANK_ADDRESS } from "./program/constants";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("test-3", () => {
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

    it("buy_tokens", async () => {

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
        var tx = await ctx.fn_buy_token_by_sol_with_permission(
            pool_idx,
            user2.publicKey,
            max_amount,
            min_amount,
            signature,
            new anchor.BN("1000000000"),
            user2.publicKey
        )
        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
    })

    it("set-pool-end", async () => {
        // set to pool end time
        var unix_time = (Date.now() / 1000) | 0;
        var tx1 = await ctx.fn_set_open_time(pool_idx, new anchor.BN(unix_time - 1), user1.publicKey);
        var tx2 = await ctx.fn_set_close_time(pool_idx, new anchor.BN(unix_time + 1), user1.publicKey);
        tx1.add(...(tx2.instructions));
        await provider.sendAndConfirm(tx1, [user1], {commitment: "confirmed"});
        await sleep(3000);
    })

    it("refund-tokens-wrong-pool-index", async () => {

        // 2ii1
        try {
            var unix_time = (Date.now() / 1000) | 0;
            var currency = token1_mint;
            var deadline = unix_time + 10;
            var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${deadline}::${10000}`)), sig_signer.secretKey));
            var tx = await ctx.fn_refund_tokens(
                10000,
                user2.publicKey,
                token1_mint,
                new anchor.BN(deadline),
                signature,
                user2.publicKey
            )
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {
            return;
        }
        assert(false, "should have thrown error");
    })

    it("refund-tokens-candidate-not-signer", async () => {

        // 2ii1
        var unix_time = (Date.now() / 1000) | 0;
        var currency = token1_mint;
        var deadline = unix_time + 10;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user1.publicKey}::${currency}::${deadline}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_refund_tokens(
            pool_idx,
            user1.publicKey,
            token1_mint,
            new anchor.BN(deadline),
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {
            return;
        }
        assert(false, "should have thrown error");
    })

    it("refund-tokens-currency-invalid", async () => {

        // 2ii1
        var unix_time = (Date.now() / 1000) | 0;
        var currency = token1_mint;
        var deadline = unix_time + 10;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${deadline}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_refund_tokens(
            pool_idx,
            user2.publicKey,
            token0_mint,
            new anchor.BN(deadline),
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    })

    it("refund-tokens-deadline-before-current-time", async () => {

        // 2ii1
        var unix_time = (Date.now() / 1000) | 0;
        var currency = token1_mint;
        var deadline = unix_time - 10;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${deadline}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_refund_tokens(
            pool_idx,
            user2.publicKey,
            token1_mint,
            new anchor.BN(deadline),
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    })

    it("refund-tokens-signature-message-invalid", async () => {

        // 2ii1
        var unix_time = (Date.now() / 1000) | 0;
        var currency = token1_mint;
        var deadline = unix_time + 10;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`..${user2.publicKey}::${currency}::${deadline}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_refund_tokens(
            pool_idx,
            user2.publicKey,
            token1_mint,
            new anchor.BN(deadline),
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    })

    it("refund-tokens-signature-signer-invalid", async () => {

        // 2ii1
        var unix_time = (Date.now() / 1000) | 0;
        var currency = token1_mint;
        var deadline = unix_time + 10;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${deadline}::${pool_idx}`)), user1.secretKey));
        var tx = await ctx.fn_refund_tokens(
            pool_idx,
            user2.publicKey,
            token1_mint,
            new anchor.BN(deadline),
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    })

    it("refund-tokens-successful", async () => {

        // 2ii1
        var unix_time = (Date.now() / 1000) | 0;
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

    it("refund-lamports-successful", async () => {

        // 2ii1
        var unix_time = (Date.now() / 1000) | 0;
        var currency = BLANK_ADDRESS;
        var deadline = unix_time + 10;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${deadline}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_refund_tokens(
            pool_idx,
            user2.publicKey,
            currency,
            new anchor.BN(deadline),
            signature,
            user2.publicKey
        )
        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
    })

    it("claim-refund-token-wrong-pool-index", async () => {

        try {
            var currency = token1_mint;
            var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${10000}`)), sig_signer.secretKey));
            var tx = await ctx.fn_claim_refund_tokens(
                10000,
                user2.publicKey,
                token1_user2_acc,
                token1_mint,
                signature,
                user2.publicKey
            )
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    })

    it("claim-refund-token-candidate-not-signer", async () => {

        var currency = token1_mint;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user1.publicKey}::${currency}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_refund_tokens(
            pool_idx,
            user1.publicKey,
            token1_user2_acc,
            token1_mint,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    })

    it("claim-refund-token-signature-message-incorrect", async () => {

        var currency = token1_mint;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`..${user2.publicKey}::${currency}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_refund_tokens(
            pool_idx,
            user2.publicKey,
            token1_user2_acc,
            token1_mint,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    })

    it("claim-refund-token-signature-signer-incorrect", async () => {

        var currency = token1_mint;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${pool_idx}`)), user1.secretKey));
        var tx = await ctx.fn_claim_refund_tokens(
            pool_idx,
            user2.publicKey,
            token1_user2_acc,
            token1_mint,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    })

    it("claim-refund-token-currency-invalid", async () => {

        try {
            var currency = token0_mint;
            var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${pool_idx}`)), sig_signer.secretKey));
            var tx = await ctx.fn_claim_refund_tokens(
                pool_idx,
                user2.publicKey,
                token1_user2_acc,
                currency,
                signature,
                user2.publicKey
            )
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    })

    it("claim-refund-token-account-of-wrong-mint", async () => {

        var currency = token1_mint;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_refund_tokens(
            pool_idx,
            user2.publicKey,
            token0_user2_acc,
            currency,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");

    })

    it("claim-refund-native-wrong-pool-index", async () => {

        try {
            var currency = BLANK_ADDRESS;
            var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${10000}`)), sig_signer.secretKey));
            var tx = await ctx.fn_claim_refund_native(
                10000,
                user2.publicKey,
                signature,
                user2.publicKey
            )
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    })

    it("claim-refund-native-candidate-not-signer", async () => {

        var currency = BLANK_ADDRESS;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user1.publicKey}::${currency}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_refund_native(
            pool_idx,
            user1.publicKey,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    })

    it("claim-refund-native-signature-wrong-message", async () => {

        var currency = BLANK_ADDRESS;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`..${user2.publicKey}::${currency}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_refund_native(
            pool_idx,
            user2.publicKey,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    })

    it("claim-refund-native-signature-wrong-signer", async () => {

        var currency = BLANK_ADDRESS;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${pool_idx}`)), user1.secretKey));
        var tx = await ctx.fn_claim_refund_native(
            pool_idx,
            user2.publicKey,
            signature,
            user2.publicKey
        )
        try {
            await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
        } catch (err) {return;}
        assert(false, "should have thrown error");
    })

    it("claim-refund-token-successful", async () => {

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

    it("claim-refund-native-successful", async () => {

        var currency = BLANK_ADDRESS;
        var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${currency}::${pool_idx}`)), sig_signer.secretKey));
        var tx = await ctx.fn_claim_refund_native(
            pool_idx,
            user2.publicKey,
            signature,
            user2.publicKey
        )
        await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    })

    // it("claim-tokens-partial-refund-complete", async () => {

    //     // 1i5
    //     // user2 claims token2
    //     var amount = new anchor.BN(2e8);
    //     var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
    //     var tx = await ctx.fn_claim_tokens(
    //         pool_idx,
    //         user2.publicKey,
    //         token0_user2_acc,
    //         amount,
    //         signature,
    //         user2.publicKey
    //     )
    //     await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    // });

    // it("claim-tokens-incorrect-pool", async () => {

    //     // 1ii2
    //     try {
    //         var amount = new anchor.BN(1e8);
    //         var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${10000}`)), sig_signer.secretKey));
    //         var tx = await ctx.fn_claim_tokens(
    //             10000,
    //             user2.publicKey,
    //             token0_user2_acc,
    //             amount,
    //             signature,
    //             user2.publicKey
    //         )
    //         await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
    //         assert(false, "should have thrown error");
    //     } catch (err) {}

    // });

    // it("claim-tokens-candidate-not-signer", async () => {

    //     // 1ii4
    //     var amount = new anchor.BN(1e8);
    //     var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user1.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
    //     var tx = await ctx.fn_claim_tokens(
    //         pool_idx,
    //         user1.publicKey,
    //         token0_user2_acc,
    //         amount,
    //         signature,
    //         user2.publicKey
    //     )
    //     try {
    //         await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
    //         assert(false, "should have thrown error");
    //     } catch (err) {}

    // });

    // it("claim-tokens-token-account-incorrect-mint", async () => {

    //     // 1ii6
    //     var amount = new anchor.BN(1e8);
    //     var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
    //     var tx = await ctx.fn_claim_tokens(
    //         pool_idx,
    //         user2.publicKey,
    //         token1_user2_acc,
    //         amount,
    //         signature,
    //         user2.publicKey
    //     )
    //     try {
    //         await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
    //         assert(false, "should have thrown error");
    //     } catch (err) {}

    // });

    // it("claim-tokens-amount-0", async () => {

    //     // 1ii7
    //     var amount = new anchor.BN(2e8); // 2e8 - 2e8 = 0
    //     var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
    //     var tx = await ctx.fn_claim_tokens(
    //         pool_idx,
    //         user2.publicKey,
    //         token0_user2_acc,
    //         amount,
    //         signature,
    //         user2.publicKey
    //     )

    //     await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    // });

    // it("claim-tokens-wrong-message-signed", async () => {

    //     // 1ii11
    //     var amount = new anchor.BN(3e8);
    //     var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`..${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
    //     var tx = await ctx.fn_claim_tokens(
    //         pool_idx,
    //         user2.publicKey,
    //         token0_user2_acc,
    //         amount,
    //         signature,
    //         user2.publicKey
    //     )

    //     try {
    //         await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
    //         assert(false, "should have thrown error");
    //     } catch (err) {}
    // });

    // it("claim-tokens-wrong-signer", async () => {

    //     // 1ii12
    //     var amount = new anchor.BN(3e8);
    //     var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), user1.secretKey));
    //     var tx = await ctx.fn_claim_tokens(
    //         pool_idx,
    //         user2.publicKey,
    //         token0_user2_acc,
    //         amount,
    //         signature,
    //         user2.publicKey
    //     )

    //     try {
    //         await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});
    //         assert(false, "should have thrown error");
    //     } catch (err) {}
    // });

    // it("claim-tokens-amount-more-than-claimable", async () => {

    //     // 1ii9
    //     var amount = new anchor.BN(1e9+1);
    //     var signature = Array.from(nacl.sign.detached(Uint8Array.from(Buffer.from(`${user2.publicKey}::${amount}::${pool_idx}`)), sig_signer.secretKey));
    //     var tx = await ctx.fn_claim_tokens(
    //         pool_idx,
    //         user2.publicKey,
    //         token0_user2_acc,
    //         amount,
    //         signature,
    //         user2.publicKey
    //     )

    //     await provider.sendAndConfirm(tx, [user2], {commitment: "confirmed"});

    // });

});

