
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;

use anchor_lang::prelude::*;


declare_id!("EckNmyVNodyR8wzhkQLUq4uWP2KEsvUuMvd3g3pwUVvA");

#[program]
pub mod dice {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, amount:u64) -> Result<()> {
        ctx.accounts.init(amount)?;
        Ok(())
    }

    pub fn place_bet(ctx: Context<PlaceBet>, seed:u128, roll:u8, amount:u64)-> Result<()>{
        ctx.accounts.create_bet(amount, roll, seed, &ctx.bumps)?;
        ctx.accounts.deposit(amount)?;
        Ok(())
    }

    pub fn refund_bet(ctx:Context<RefundBet>)->Result<()>{
        ctx.accounts.refund_bet(&ctx.bumps)
    }

    pub fn resolve_bet(ctx:Context<ResolveBet>, sig:Vec<u8>) ->Result<()>{
        ctx.accounts.verify_ed25519_signature(&sig)?;
        ctx.accounts.resolve_bet(&ctx.bumps, &sig)?;
        Ok(())
    }

}
