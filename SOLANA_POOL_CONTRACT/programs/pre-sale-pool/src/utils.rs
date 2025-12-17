use solana_program::system_instruction;
use anchor_lang::prelude::*;
use anchor_spl::token::*;
use crate::my_accounts::*;
use crate::*;

pub fn get_seed(s: String) -> [u8; 32] {
    anchor_lang::solana_program::hash::hash(s.as_bytes()).to_bytes()
}

pub fn _forward_lamports<'info>(
        from_account: &Signer<'info>,
        to_account: &AccountInfo<'info>,
        system_program: &AccountInfo<'info>,
        amount: u64
    ) -> Result<()> {

    let transfer_instruction = system_instruction::transfer(from_account.key, to_account.key, amount);
    anchor_lang::solana_program::program::invoke_signed(
        &transfer_instruction,
        &[
            from_account.to_account_info(),
            to_account.clone(),
            system_program.to_account_info()
        ],
        &[],
    )?;

    Ok(())
}

pub fn _forward_lamports_from_self<'info>(
        from_account: &AccountInfo<'info>,
        to_account: &AccountInfo<'info>,
        amount: u64
    ) -> Result<()> {

    **from_account.try_borrow_mut_lamports()? -= amount;
    **to_account.try_borrow_mut_lamports()? += amount;

    Ok(())
}

pub fn _forward_tokens_from_self<'info>(
        program_id: &Pubkey,
        pool_index: u16,
        from_account: &AccountInfo<'info>,
        to_account: &AccountInfo<'info>,
        authority: &AccountInfo<'info>,
        token_program: &AccountInfo<'info>,
        amount: u64
    ) -> Result<()> {
    let cpi_accounts = Transfer {
        from: from_account.to_account_info(),
        to: to_account.to_account_info(),
        authority: authority.to_account_info()
    };
    let cpi_program = token_program.to_account_info();

    let seed = &get_seed(format!("POOL::METADATA::{}", pool_index));
    let (_, bump_seed) = Pubkey::find_program_address(&[seed], program_id);
    let signers: &[&[&[u8]]] = &[&[seed, &[bump_seed]]];

    let ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, &signers);

    let ix = spl_token::instruction::transfer(
        &spl_token::ID,
        ctx.accounts.from.key,
        ctx.accounts.to.key,
        ctx.accounts.authority.key,
        &[],
        amount,
    )?;
    solana_program::program::invoke_signed(
        &ix,
        &[
            ctx.accounts.from,
            ctx.accounts.to,
            ctx.accounts.authority,
        ],
        ctx.signer_seeds,
    )?;

    Ok(())
}

pub fn _forward_tokens<'info>(
        from_account: &AccountInfo<'info>,
        to_account: &AccountInfo<'info>,
        authority: &Signer<'info>,
        token_program: &AccountInfo<'info>,
        amount: u64
    ) -> Result<()> {
    let cpi_accounts = Transfer {
        from: from_account.to_account_info(),
        to: to_account.to_account_info(),
        authority: authority.to_account_info(),
    };
    let cpi_program = token_program.to_account_info();

    transfer(
        CpiContext::new(cpi_program, cpi_accounts),
        amount,
    )?;

    Ok(())
}

pub fn _valid_purchase(pool_metadata: &Account<PoolMetadata>) -> bool {
    let now_ts: u64 = Clock::get().unwrap().unix_timestamp as u64;
    let within_period: bool = now_ts >= pool_metadata.open_time && now_ts <= pool_metadata.close_time;
    return within_period;
}

pub fn _get_offered_currency_to_token_amount(rate: u64, decimals: u8, amount: u64) -> u64 {
    return (amount as u128).checked_mul(rate as u128).unwrap().checked_div(10_u128.checked_pow(decimals as u32).unwrap()).unwrap().try_into().unwrap();
}

pub fn _verify_buy_sig(
    signer: &Pubkey,
    ix_sysvar: &AccountInfo,
    signature: &[u8; 64],
    pool_index: u16,
    candidate: &Pubkey,
    max_amount: u64,
    min_amount: u64
) -> Result<()> {
    let current_index: usize = load_current_index_checked(ix_sysvar).unwrap().into();
    let ix: Instruction = load_instruction_at_checked(current_index - 1, ix_sysvar)?;
    let msg = format!("{}::{}::{}::{}", candidate, max_amount, min_amount, pool_index);
    ed25519::verify_ed25519_ix(&ix, &signer.to_bytes(), msg.as_bytes(), signature)?;
    Ok(())
}

pub fn _update_purchasing_state(
    pool_metadata: &mut Account<PoolMetadata>,
    offered_currency: &mut Account<OfferedCurrency>,
    user_purchased: &mut Account<UserPurchased>,
    user_by_currency: &mut Account<UserByCurrency>,
    buy_currency_amount: u64,
    token_amount: u64
) -> Result<()> {
    offered_currency.currency_raised_amount = offered_currency.currency_raised_amount.checked_add(buy_currency_amount).unwrap();
    pool_metadata.token_sold = pool_metadata.token_sold.checked_add(token_amount).unwrap();
    user_purchased.amount = user_purchased.amount.checked_add(token_amount).unwrap();
    user_by_currency.user_purchased_by_currency = user_by_currency.user_purchased_by_currency.checked_add(token_amount).unwrap();
    pool_metadata.total_unclaimed = pool_metadata.total_unclaimed.checked_add(token_amount).unwrap();
    user_by_currency.invested_amount_of = user_by_currency.invested_amount_of.checked_add(buy_currency_amount).unwrap();
    Ok(())
}