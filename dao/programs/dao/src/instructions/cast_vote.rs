use anchor_lang:: prelude::*;
use anchor_spl::token:: TokenAccount;
use crate::state::{Proposal, Dao, Vote};
use crate::error::ErrorCode::{Overflow, InvalidVoteType};

#[derive(Accounts)]
pub struct CastVote<'info>{

    #[account(mut)]
    pub voter: Signer<'info>,

     #[account(mut)]
    pub dao_account:Account<'info, Dao>,

    #[account(mut)]
    pub proposal:Account<'info, Proposal>,

    #[account(
        init, 
        payer= voter,
        space = Vote::DISCRIMINATOR.len() + Vote::INIT_SPACE,
        seeds = [b"vote", voter.key().as_ref(), proposal.key().as_ref()],
        bump
    )]
    pub vote:Account<'info, Vote>,

    pub creator_token_account: Account<'info, TokenAccount>,

    pub system_program:Program<'info, System>
}

impl<'info>CastVote<'info>{
    pub fn cast_vote(&mut self, bumps:&CastVoteBumps, vote_type: u8)-> Result<()>{
        
        let vote_account = &mut self.vote;
        let proposal_account = &mut self.proposal;
        
        let voting_credits = (self.creator_token_account.amount as f64).sqrt() as u64;

        vote_account.set_inner(Vote { authority: self.voter.key(), vote_type, vote_credits: voting_credits, bump: bumps.vote });

        match vote_type {
            0 => {
                proposal_account.no_vote_count = proposal_account.no_vote_count.checked_add(voting_credits).ok_or(Overflow)?;
            }
            1 => {
                proposal_account.yes_vote_count = proposal_account.yes_vote_count.checked_add(voting_credits).ok_or(Overflow)?;
            }
            _ => {
                return Err(error!(InvalidVoteType));
            }
        }

        Ok(())
    }
}