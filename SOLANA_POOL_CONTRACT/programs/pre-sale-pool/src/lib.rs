pub mod my_errors;
pub mod my_contexts;
pub mod my_accounts;
pub mod utils;
pub mod ed25519;

use my_errors::IDOPoolError;
use my_contexts::*;
use utils::*;

use anchor_lang::prelude::*;
use anchor_spl::token::accessor::amount;
use solana_program::instruction::Instruction;
use solana_program::sysvar::instructions::{load_current_index_checked, load_instruction_at_checked};
use std::str::FromStr;

declare_id!("8ZYgDvjS488UEf7FgGdP4fXYhNFXAzp8nBVo9crysHBx");

#[program]
pub mod pre_sale_pool {
    use super::*;

    // run once after deployment to create required accounts
    pub fn initialize(_ctx: Context<InitializeContext>) -> Result<()> {
        Ok(())
    }

    pub fn register_pool(
        ctx: Context<RegisterPoolContext>,
        _token_mint: Pubkey, // token mint of the token being sold
        _token_account: Pubkey, // token account of the token being sold (should be owned by the pool_metadata pda of the given pool)
        _duration: u64,
        _open_time: u64,
        _signer: Pubkey // signer that is required in the signature verifications
    ) -> Result<()> {

        require!(_signer.to_string() != "11111111111111111111111111111111", IDOPoolError::ZeroAddress);
        require!(_duration != 0, IDOPoolError::ZeroDuration);

        ctx.accounts.pools_count.count += 1;

        let pool_metadata = &mut ctx.accounts.pool_metadata;
        pool_metadata.owner = ctx.accounts.user.key();
        pool_metadata.index =  ctx.accounts.pools_count.count - 1;
        pool_metadata.token_mint = _token_mint;
        pool_metadata.token_account = _token_account;
        pool_metadata.open_time = _open_time;
        pool_metadata.close_time = _open_time.checked_add(_duration).ok_or(IDOPoolError::ArithmeticError)?;
        pool_metadata.signer = _signer;
        pool_metadata.token_sold = 0;
        pool_metadata.total_unclaimed = 0;
        pool_metadata.total_refunded = 0;

        msg!("Presale Pool Created {{ registeredBy: {:?}, token: {:?}, poolId: {:?} }} ",
            ctx.accounts.user.key().to_string(),
            _token_mint.to_string(),
            ctx.accounts.pools_count.count - 1
        );

        Ok(())
    }

    pub fn set_offered_lamports_data(
        ctx: Context<SetOfferedLamportsDataContext>,
        _pool_index: u16,
        _rate: u64,
        _decimals: u8,
        _funding_account: Pubkey // account to which the lamports have to be initially forwarded to
    ) -> Result<()> {

        require!(_rate != 0, IDOPoolError::ZeroOfferedRate);

        ctx.accounts.offered_currency.rate = _rate;
        ctx.accounts.offered_currency.decimals = _decimals;
        ctx.accounts.offered_currency.account = Pubkey::from_str("11111111111111111111111111111111").unwrap();
        ctx.accounts.offered_currency.funding_account = _funding_account;

        msg!("Pool Stats Changed");

        Ok(())
    }

    pub fn set_offered_lamports_rate(
        ctx: Context<UpdateOfferedLamportsDataContext>,
        _pool_index: u16,
        _rate: u64
    ) -> Result<()> {

        require!(_rate != 0, IDOPoolError::ZeroOfferedRate);

        ctx.accounts.offered_currency.rate = _rate;

        msg!("Pool Stats Changed");

        Ok(())
    }

    pub fn set_offered_lamports_decimals(
        ctx: Context<UpdateOfferedLamportsDataContext>,
        _pool_index: u16,
        _decimals: u8
    ) -> Result<()> {

        ctx.accounts.offered_currency.decimals = _decimals;

        msg!("Pool Stats Changed");

        Ok(())
    }

    pub fn set_offered_token_data(
        ctx: Context<SetOfferedTokenDataContext>,
        _pool_index: u16,
        _token_mint: Pubkey,
        _rate: u64,
        _decimals: u8,
        _account: Pubkey, // token account under ownership of the pool_metadata pda
        _funding_account: Pubkey // account to which the currency has to be initially forwarded to
    ) -> Result<()> {

        require!(_rate != 0, IDOPoolError::ZeroOfferedRate);

        ctx.accounts.offered_currency.rate = _rate;
        ctx.accounts.offered_currency.decimals = _decimals;
        ctx.accounts.offered_currency.account = _account;
        ctx.accounts.offered_currency.funding_account = _funding_account;

        msg!("Pool Stats Changed");

        Ok(())
    }

    pub fn set_offered_token_rate(
        ctx: Context<UpdateOfferedTokenDataContext>,
        _pool_index: u16,
        _token_mint: Pubkey,
        _rate: u64
    ) -> Result<()> {

        require!(_rate != 0, IDOPoolError::ZeroOfferedRate);

        ctx.accounts.offered_currency.rate = _rate;

        msg!("Pool Stats Changed");

        Ok(())
    }

    pub fn set_offered_token_decimals(
        ctx: Context<UpdateOfferedTokenDataContext>,
        _pool_index: u16,
        _token_mint: Pubkey,
        _decimals: u8
    ) -> Result<()> {

        ctx.accounts.offered_currency.decimals = _decimals;

        msg!("Pool Stats Changed");

        Ok(())
    }

    pub fn transfer_pool_ownership(
        ctx: Context<SetPoolMetadataContext>,
        _pool_index: u16,
        _new_owner: Pubkey
    ) -> Result<()> {

        require!(_new_owner.to_string() != "11111111111111111111111111111111", IDOPoolError::ZeroAddress);
        require!(_new_owner != ctx.accounts.pool_metadata.owner, IDOPoolError::InvalidOwner);

        ctx.accounts.pool_metadata.owner = _new_owner;

        Ok(())
    }

    pub fn set_new_signer(ctx: Context<SetPoolMetadataContext>, _pool_index: u16, _new_signer: Pubkey) -> Result<()> {

        require!(
            ctx.accounts.pool_metadata.signer != _new_signer &&
            _new_signer.to_string() != "11111111111111111111111111111111"
            , IDOPoolError::InvalidSigner
        );

        ctx.accounts.pool_metadata.signer = _new_signer;

        Ok(())

    }

    pub fn set_close_time(ctx: Context<SetPoolMetadataContext>, _pool_index: u16, _close_time: u64) -> Result<()> {

        let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
        require!(_close_time >= now_ts && _close_time > ctx.accounts.pool_metadata.open_time, IDOPoolError::InvalidTime);
        ctx.accounts.pool_metadata.close_time = _close_time;

        msg!("Pool Stats Changed");

        Ok(())

    }

    pub fn set_open_time(ctx: Context<SetPoolMetadataContext>, _pool_index: u16, _open_time: u64) -> Result<()> {

        require!(_open_time < ctx.accounts.pool_metadata.close_time, IDOPoolError::InvalidTime);
        ctx.accounts.pool_metadata.open_time = _open_time;

        msg!("Pool Stats Changed");

        Ok(())

    }

    pub fn change_sale_token(
        ctx: Context<ChangeSaleTokenContext>,
        _pool_index: u16,
        _token_mint: Pubkey,
        _token_account: Pubkey
    ) -> Result<()> {

        ctx.accounts.pool_metadata.token_mint = _token_mint;
        ctx.accounts.pool_metadata.token_account = _token_account;

        msg!("Token Changed {{ mint: {:?}, account: {:?} }}",
            _token_mint.to_string(),
            _token_account.to_string()
        );

        Ok(())

    }

    pub fn buy_token_by_sol_with_permission(
        ctx: Context<BuyTokenBySolContext>,
        _pool_index: u16,
        _candidate: Pubkey,
        _max_amount: u64,
        _min_amount: u64,
        _signature: [u8; 64],
        _lamport_amount: u64
    ) -> Result<()> {

        require!(ctx.accounts.user_by_currency.user_refund_token_currency_amount == 0, IDOPoolError::UserRefunded);
        require!(ctx.accounts.offered_currency.rate != 0, IDOPoolError::PurchaseMethodNotAllowed);

        require!(_lamport_amount != 0, IDOPoolError::InvalidLamportAmount);
        require!(_valid_purchase(&ctx.accounts.pool_metadata), IDOPoolError::PoolEnded);

        // verify signature by confirming previous instruction was sent to ED25519 Program and was successful
        _verify_buy_sig(&ctx.accounts.pool_metadata.signer, &ctx.accounts.ix_sysvar, &_signature, _pool_index, &_candidate, _max_amount, _min_amount)?;

        let token_amount = _get_offered_currency_to_token_amount(ctx.accounts.offered_currency.rate, ctx.accounts.offered_currency.decimals, _lamport_amount);

        require!(
            amount(&ctx.accounts.token_account.to_account_info()).unwrap().checked_sub(ctx.accounts.pool_metadata.total_unclaimed).unwrap() >= token_amount,
            IDOPoolError::NotEnoughTokens
        );

        require!(
            ctx.accounts.user_purchased.amount.checked_add(token_amount).unwrap() >= _min_amount,
            IDOPoolError::MinAmountUnreached
        );

        require!(
            ctx.accounts.user_purchased.amount.checked_add(token_amount).unwrap() <= _max_amount,
            IDOPoolError::ExceededAllowance
        );

        _forward_lamports(&ctx.accounts.user, &ctx.accounts.funding_wallet, &ctx.accounts.system_program, _lamport_amount)?;

        _update_purchasing_state(
            &mut ctx.accounts.pool_metadata,
            &mut ctx.accounts.offered_currency,
            &mut ctx.accounts.user_purchased,
            &mut ctx.accounts.user_by_currency,
            _lamport_amount,
            token_amount
        )?;

        msg!("Token Purchased By Sol {{ candidate: {:?}, value: {:?}, amount: {:?} }}",
            _candidate.to_string(),
            _lamport_amount,
            token_amount
        );

        Ok(())
    }

    pub fn buy_token_by_token_with_permission(
        ctx: Context<BuyTokenByTokenContext>,
        _pool_index: u16,
        _candidate: Pubkey,
        _max_amount: u64,
        _min_amount: u64,
        _signature: [u8; 64],
        _token: Pubkey,
        _token_amount: u64,
        _token_from_account: Pubkey
    ) -> Result<()> {

        require!(ctx.accounts.user_by_currency.user_refund_token_currency_amount == 0, IDOPoolError::UserRefunded);
        require!(ctx.accounts.offered_currency.rate != 0, IDOPoolError::PurchaseMethodNotAllowed);

        require!(_valid_purchase(&ctx.accounts.pool_metadata), IDOPoolError::PoolEnded);

        // verify signature by confirming previous instruction was sent to ED25519 Program and was successful
        _verify_buy_sig(&ctx.accounts.pool_metadata.signer, &ctx.accounts.ix_sysvar, &_signature, _pool_index, &_candidate, _max_amount, _min_amount)?;

        require!(_token_amount != 0, IDOPoolError::InvalidLamportAmount);

        let token_amount = _get_offered_currency_to_token_amount(ctx.accounts.offered_currency.rate, ctx.accounts.offered_currency.decimals, _token_amount);
        require!(
            amount(&ctx.accounts.sell_token_account).unwrap().checked_sub(ctx.accounts.pool_metadata.total_unclaimed).unwrap() >= token_amount,
            IDOPoolError::NotEnoughTokens
        );

        require!(
            ctx.accounts.user_purchased.amount.checked_add(token_amount).unwrap() >= _min_amount,
            IDOPoolError::MinAmountUnreached
        );

        require!(
            ctx.accounts.user_purchased.amount.checked_add(token_amount).unwrap() <= _max_amount,
            IDOPoolError::ExceededAllowance
        );

        _forward_tokens(
            &ctx.accounts.token_from_account.to_account_info(),
            &ctx.accounts.token_to_account,
            &ctx.accounts.user,
            &ctx.accounts.token_program,
            _token_amount
        )?;

        _update_purchasing_state(
            &mut ctx.accounts.pool_metadata,
            &mut ctx.accounts.offered_currency,
            &mut ctx.accounts.user_purchased,
            &mut ctx.accounts.user_by_currency,
            _token_amount,
            token_amount
        )?;

        msg!("TokenPurchaseByToken {{ candidate: {:?}, token: {:?}, value: {:?}, amount: {:?} }}",
            _candidate.to_string(),
            _token.to_string(),
            _token_amount,
            token_amount
        );

        Ok(())
    }

    pub fn refund_remaining_tokens(
        ctx: Context<RefundRemainingTokensContext>,
        _pool_index: u16,
        _wallet: Pubkey
    ) -> Result<()> {

        let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
        require!(now_ts >= ctx.accounts.pool_metadata.close_time, IDOPoolError::PoolNotEnded);
        require!(
            amount(&ctx.accounts.sell_token_account).unwrap().checked_sub(ctx.accounts.pool_metadata.total_unclaimed).unwrap() > 0,
            IDOPoolError::EmptyBalance
        );

        let remaining_tokens = amount(&ctx.accounts.sell_token_account).unwrap().checked_sub(ctx.accounts.pool_metadata.total_unclaimed).unwrap();
        _forward_tokens_from_self(
            &ctx.program_id,
            _pool_index,
            &ctx.accounts.sell_token_account,
            &ctx.accounts.wallet.to_account_info(),
            &ctx.accounts.pool_metadata.to_account_info(),
            &ctx.accounts.token_program,
            remaining_tokens
        )?;

        msg!("RefundedIDOToken {{ wallet: {:?}, amount: {:?} }}",
            _wallet.to_string(),
            remaining_tokens
        );

        Ok(())
    }

    pub fn refund_remaining_token_currency(
        ctx: Context<RefundRemainingTokenCurrencyContext>,
        _pool_index: u16,
        _currency: Pubkey,
        _wallet: Pubkey
    ) -> Result<()> {

        let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
        require!(now_ts >= ctx.accounts.pool_metadata.close_time, IDOPoolError::PoolNotEnded);
        require!(amount(&ctx.accounts.offered_currency_account).unwrap() > 0, IDOPoolError::EmptyBalance);

        let remaining_tokens = amount(&ctx.accounts.offered_currency_account).unwrap();
        _forward_tokens_from_self(
            &ctx.program_id,
            _pool_index,
            &ctx.accounts.offered_currency_account,
            &ctx.accounts.wallet.to_account_info(),
            &ctx.accounts.pool_metadata.to_account_info(),
            &ctx.accounts.token_program,
            remaining_tokens
        )?;

        msg!("RefundedIDOCurrency {{ currency: {:?}, wallet: {:?}, amount: {:?} }}",
            _currency.to_string(),
            _wallet.to_string(),
            remaining_tokens
        );

        Ok(())
    }

    pub fn refund_remaining_native_currency(
        ctx: Context<RefundRemainingNativeCurrencyContext>,
        _pool_index: u16,
        _wallet: Pubkey
    ) -> Result<()> {

        let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
        require!(now_ts >= ctx.accounts.pool_metadata.close_time, IDOPoolError::PoolNotEnded);
        let remaining_lamports = ctx.accounts.pool_metadata.to_account_info().lamports();
        require!(remaining_lamports > 0, IDOPoolError::EmptyBalance);

        _forward_lamports_from_self(
            &ctx.accounts.pool_metadata.to_account_info(),
            &ctx.accounts.wallet,
            remaining_lamports
        )?;

        msg!("RefundedIDOCurrency {{ currency: lamports, wallet: {:?}, amount: {:?} }}",
            _wallet.to_string(),
            remaining_lamports
        );

        Ok(())
    }

    pub fn claim_tokens(
        ctx: Context<ClaimTokensContext>,
        _pool_index: u16,
        _candidate: Pubkey,
        _token_account: Pubkey,
        _amount: u64,
        _signature: [u8; 64]
    ) -> Result<()> {

        // verify signature by confirming previous instruction was sent to ED25519 Program and was successful. Claim Sig
        let current_index: usize = load_current_index_checked(&ctx.accounts.ix_sysvar).unwrap().into();
        let ix: Instruction = load_instruction_at_checked(current_index - 1, &ctx.accounts.ix_sysvar)?;
        let msg = format!("{}::{}::{}", _candidate, _amount, ctx.accounts.pool_metadata.index);
        ed25519::verify_ed25519_ix(&ix, &ctx.accounts.pool_metadata.signer.to_bytes(), msg.as_bytes(), &_signature)?;

        let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
        require!(now_ts >= ctx.accounts.pool_metadata.close_time, IDOPoolError::PoolNotEnded);
        require!(_amount >= ctx.accounts.user_claimed.amount, IDOPoolError::AmountLessThanClaimed);

        let max_claim_amount: u64 = ctx.accounts.user_purchased.amount.checked_sub(ctx.accounts.user_claimed.amount).unwrap();
        let mut claim_amount: u64 = _amount.checked_sub(ctx.accounts.user_claimed.amount).unwrap();

        if claim_amount > max_claim_amount {
            claim_amount = max_claim_amount;
        }

        ctx.accounts.user_claimed.amount = ctx.accounts.user_claimed.amount.checked_add(claim_amount).unwrap();

        _forward_tokens_from_self(
            &ctx.program_id,
            _pool_index,
            &ctx.accounts.sell_token_account,
            &ctx.accounts.candidate_token_account.to_account_info(),
            &ctx.accounts.pool_metadata.to_account_info(),
            &ctx.accounts.token_program.to_account_info(),
            claim_amount
        )?;

        ctx.accounts.pool_metadata.total_unclaimed = ctx.accounts.pool_metadata.total_unclaimed.checked_sub(claim_amount).unwrap();

        msg!("TokenClaimed {{ user: {:?}, amount: {:?} }}",
            _candidate.to_string(),
            claim_amount
        );

        Ok(())
    }

    pub fn refund_tokens(
        ctx: Context<RefundTokensContext>,
        _pool_index: u16,
        _candidate: Pubkey,
        _currency: Pubkey,
        _deadline: u64,
        _signature: [u8; 64]
    ) -> Result<()> {

        let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
        require!(now_ts >= ctx.accounts.pool_metadata.close_time, IDOPoolError::PoolNotEnded);
        require!(now_ts <= _deadline, IDOPoolError::RefundEnded);

        require!(
            ctx.accounts.user_claimed.amount == 0 &&
            ctx.accounts.user_by_currency.user_purchased_by_currency > 0,
            IDOPoolError::NotAllowedToRefund
        );

        // verify signature by confirming previous instruction was sent to ED25519 Program and was successful. Request Refund Sig
        let current_index: usize = load_current_index_checked(&ctx.accounts.ix_sysvar).unwrap().into();
        let ix: Instruction = load_instruction_at_checked(current_index - 1, &ctx.accounts.ix_sysvar)?;
        let msg = format!("{}::{}::{}::{}", _candidate, _currency, _deadline, ctx.accounts.pool_metadata.index);
        ed25519::verify_ed25519_ix(&ix, &ctx.accounts.pool_metadata.signer.to_bytes(), msg.as_bytes(), &_signature)?;

        let currency_amount: u64 = ctx.accounts.user_by_currency.invested_amount_of;
        require!(currency_amount > 0, IDOPoolError::CurrencyRefundNotAllowed);

        ctx.accounts.user_by_currency.user_refund_token_currency_amount = currency_amount;
        ctx.accounts.user_by_currency.user_refund_token_currency = _currency;
        ctx.accounts.user_by_currency.user_refund_token_is_claimed = false;

        let refund_token_amount = ctx.accounts.user_by_currency.user_purchased_by_currency;
        ctx.accounts.refund_currency.total = ctx.accounts.refund_currency.total.checked_add(currency_amount).unwrap();
        ctx.accounts.refund_currency.normal = ctx.accounts.refund_currency.normal.checked_add(currency_amount).unwrap();

        ctx.accounts.pool_metadata.total_unclaimed = ctx.accounts.pool_metadata.total_unclaimed.checked_sub(refund_token_amount).unwrap();
        ctx.accounts.pool_metadata.token_sold = ctx.accounts.pool_metadata.token_sold.checked_sub(refund_token_amount).unwrap();
        ctx.accounts.pool_metadata.total_refunded = ctx.accounts.pool_metadata.total_refunded.checked_add(refund_token_amount).unwrap();

        ctx.accounts.user_purchased.amount = ctx.accounts.user_purchased.amount.checked_sub(refund_token_amount).unwrap();
        ctx.accounts.user_by_currency.user_purchased_by_currency = 0;

        ctx.accounts.offered_currency.currency_raised_amount = ctx.accounts.offered_currency.currency_raised_amount.checked_sub(currency_amount).unwrap();
        ctx.accounts.user_by_currency.invested_amount_of = 0;

        msg!("RefundToken {{ user: {:?}, currency_amount: {:?}, currency: {:?} }}",
            _candidate.to_string(),
            currency_amount,
            _currency.to_string()
        );

        Ok(())
    }

    pub fn claim_refund_tokens(
        ctx: Context<ClaimRefundTokensContext>,
        _pool_index: u16,
        _candidate: Pubkey,
        _token_account: Pubkey,
        _currency: Pubkey,
        _signature: [u8; 64]
    ) -> Result<()> {
        let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
        require!(now_ts >= ctx.accounts.pool_metadata.close_time, IDOPoolError::PoolNotEnded);
        require!(
            ctx.accounts.user_by_currency.user_refund_token_currency_amount > 0 &&
            !ctx.accounts.user_by_currency.user_refund_token_is_claimed,
            IDOPoolError::RefundClaimNotAllowed
        );

        // verify signature by confirming previous instruction was sent to ED25519 Program and was successful. Claim Refund Sig
        let current_index: usize = load_current_index_checked(&ctx.accounts.ix_sysvar).unwrap().into();
        let ix: Instruction = load_instruction_at_checked(current_index - 1, &ctx.accounts.ix_sysvar)?;
        let msg = format!("{}::{}::{}", _candidate, _currency, ctx.accounts.pool_metadata.index);
        ed25519::verify_ed25519_ix(&ix, &ctx.accounts.pool_metadata.signer.to_bytes(), msg.as_bytes(), &_signature)?;

        ctx.accounts.refund_currency.normal = ctx.accounts.refund_currency.normal.checked_sub(
            ctx.accounts.user_by_currency.user_refund_token_currency_amount
        ).unwrap();
        ctx.accounts.user_by_currency.user_refund_token_is_claimed = true;

        let claim_amount: u64 = ctx.accounts.user_by_currency.user_refund_token_currency_amount;

        require!(amount(&ctx.accounts.offered_currency_account).unwrap() >= claim_amount, IDOPoolError::RefundClaimInsufficientToken);

        _forward_tokens_from_self(
            &ctx.program_id,
            _pool_index,
            &ctx.accounts.offered_currency_account.to_account_info(),
            &ctx.accounts.candidate_token_account.to_account_info(),
            &ctx.accounts.pool_metadata.to_account_info(),
            &ctx.accounts.token_program.to_account_info(),
            claim_amount
        )?;

        msg!("ClaimRefund {{ user: {:?}, currency_amount: {:?}, currency: {:?} }}",
            _candidate.to_string(),
            claim_amount,
            _currency.to_string()
        );

        Ok(())

    }

    pub fn claim_refund_native(
        ctx: Context<ClaimRefundNativeContext>,
        _pool_index: u16,
        _candidate: Pubkey,
        _signature: [u8; 64]
    ) -> Result<()> {
        let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
        require!(now_ts >= ctx.accounts.pool_metadata.close_time, IDOPoolError::PoolNotEnded);
        require!(
            ctx.accounts.user_by_currency.user_refund_token_currency_amount > 0 &&
            !ctx.accounts.user_by_currency.user_refund_token_is_claimed,
            IDOPoolError::RefundClaimNotAllowed
        );

        // verify signature by confirming previous instruction was sent to ED25519 Program and was successful. Claim Refund Sig
        let current_index: usize = load_current_index_checked(&ctx.accounts.ix_sysvar).unwrap().into();
        let ix: Instruction = load_instruction_at_checked(current_index - 1, &ctx.accounts.ix_sysvar)?;
        let msg = format!("{}::{}::{}", _candidate, "11111111111111111111111111111111", ctx.accounts.pool_metadata.index);
        ed25519::verify_ed25519_ix(&ix, &ctx.accounts.pool_metadata.signer.to_bytes(), msg.as_bytes(), &_signature)?;

        ctx.accounts.refund_currency.normal = ctx.accounts.refund_currency.normal.checked_sub(
            ctx.accounts.user_by_currency.user_refund_token_currency_amount
        ).unwrap();
        ctx.accounts.user_by_currency.user_refund_token_is_claimed = true;

        let claim_amount: u64 = ctx.accounts.user_by_currency.user_refund_token_currency_amount;

        require!(ctx.accounts.pool_metadata.to_account_info().lamports() >= claim_amount, IDOPoolError::RefundClaimInsufficientToken);

        _forward_lamports_from_self(
            &ctx.accounts.pool_metadata.to_account_info(),
            &ctx.accounts.user.to_account_info(),
            claim_amount
        )?;

        msg!("ClaimRefund {{ user: {:?}, currency_amount: {:?}, currency: lamports }}",
            _candidate.to_string(),
            claim_amount
        );

        Ok(())

    }

}