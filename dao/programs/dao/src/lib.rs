pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("Hs5cchPkkcEyTyagVZh4gE1KsPgdLb8nV6mUmXrE178t");

#[program]
pub mod dao {
    use super::*;

    pub fn initialize(ctx: Context<InitDao>, name:String, ) -> Result<()> {
       let _ = ctx.accounts.init_dao(name, &ctx.bumps);
        Ok(())
    }

    pub fn init_proposal(ctx:Context<InitProposalContext>, metadata:String) ->Result<()>{
       let _ = ctx.accounts.init_proposal_context(&ctx.bumps, metadata);
        Ok(())
    }

    pub fn cast_vote(ctx:Context<CastVote>, vote_type:u8) ->Result<()>{
       let _ = ctx.accounts.cast_vote(&ctx.bumps, vote_type);
        Ok(())
    }
}
