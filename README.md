# MoonCrash Provably Fair Verifier

Welcome to the official Provably Fair repository for **Mooncrash**. 
We believe in 100% transparency. Here, you can cryptographically verify that every game round is completely fair and has not been manipulated.

## How Our "Commit-Reveal" Scheme Works

To prove that we cannot change the outcome of a game after you place a bet, we use a strictly delayed Commitment-Reveal scheme tied to the Bitcoin blockchain.

**1. The Pledge (Commitment)**
Before a new Epoch begins, we generate a chain of 1,000,000 hashes. We take the very first hash (`genesis_hash`) and publish it in the `config.js` file here. 
At the same time, we announce a **future Bitcoin block number** (usually 400 blocks ahead, which takes about 2-3 days to mine). 
*By doing this, we lock our hash chain. We cannot change it, and we do not know the outcome of the games because the Bitcoin block hasn't been mined yet.*

**2. The Reveal**
Once the Bitcoin miners mine the exact block we specified, we take its hash and publish it here as the `public_secret` (Salt). 
Now the math is complete. The game uses this exact Salt and the locked hash chain to generate multipliers.

## How to Verify Your Game

1. Open the [Mooncrash Verifier Tool](https://mooncrash-app.github.io/mooncrash-verifier/).
2. Enter your **Game ID** and the **Hash** revealed at the end of the round (optionally the **Commitment** shown before the round).
3. Click **Verify**.
4. The tool will reproduce the multiplier for that round (and as many earlier rounds as you set in **Rounds**) using the locked hash chain and the Bitcoin `public_secret`. The multipliers must match the multipliers you saw in the game.

*Math cannot be cheated.*
