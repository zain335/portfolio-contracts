# pad_solana_contract

## Installation Guide (MacOS)
### Rust Installation
1) Open terminal and run `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | bash -s -- -y --no-modify-path`
2) Change terminal's current directory to home using command `cd ~`
3) Open `.bash_profile` by using the command `sudo nano .bash_profile`
4) Add the line `export PATH="$HOME/.cargo/bin:$PATH"` to the `.bash_profile` file. Then save it and quit.
5) Restart terminal
6) Use the command `rustup --version` to ensure that a description of rustup is given to you. This will confirm successful installation.

### Solana Installation:
1) Run `sh -c "$(curl -sSfL https://release.solana.com/v1.18.17/install)"`
2) Change terminal's current directory to home using command `cd ~`
3) Open `.bash_profile` by using the command `sudo nano .bash_profile`
4) Add the line `export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"` to the `.bash_profile` file. Then save it and quit.
5) Restart terminal
6) Use the command `solana --version` to ensure that a description of solana is given to you. This will confirm successful installation.

### Node and Yarn Installation:
1) Run `curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash`
2) Change terminal's current directory to home using command `cd ~`
3) Open `.bash_profile` file by using the command `sudo nano .bash_profile`
4) Add the following lines to the `.bash_profile` file. Then save it and quit.
```
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"
```
5) Run `nvm install 21`
6) Run `nvm use 21`
7) Run `node -v`. It should print `v21...`
8) Run `npm i -g yarn`

### Anchor Installation:
1) Run `cargo install --git https://github.com/coral-xyz/anchor avm --locked --force`
2) Run `avm install 0.29`
3) Run `avm use 0.29.0`
4) Run `anchor --version`. It should print anchor version information. Ensure that it version `0.29...`

### Setup git project:
1) Download or clone git project
2) Open project folder in terminal
3) Run `anchor build`
4) Ensure node version 21 is selected by running `node -v`. It a different version is selected, run `nvm use 21` to shift to version 21.
4) Run `npm i`
5) Create `.env` file and paste the following lines to it.
```
PRIVATE_KEY=
PROGRAM_PRIVATE_KEY=
KEYPAIR_PATH=
```
- **PRIVATE_KEY** will have the private key of the account with which you want to deploy program
- **PROGRAM_PRIVATE_KEY** will have the private key of the address where the program will be deployed. You can leave this empty (a random address will be selected in that case)
- **KEYPAIR_PATH** will have the path of the keypair file which is set in your solana config. You can check it by running `solana config get`
7) Run `node utils/sync.js`
8) Run `anchor keys sync`

### Do deployment:
1) Change cluster in `Anchor.toml` file to `mainnet`/ `devnet` or `testnet`
2) Run `anchor keys sync` to ensure the keys are correct
3) Run `solana config set -u <rpc http endpoint> --ws <rpc wss endpoint>`
4) Run `solana cluster-version` to get the version of the cluster
5) Run `solana-install init <retrieved cluster version>` to update solana-cli version
6) Check ideal compute unit price from https://solana.gears.bot/deploy-cmd
7) Run `solana program deploy ./target/deploy/pre_sale_pool.so --with-compute-unit-price <ideal compute unit price> --max-sign-attempts 1000` to try deploying the program

