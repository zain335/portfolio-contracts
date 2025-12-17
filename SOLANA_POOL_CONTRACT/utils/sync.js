
const { privateKeyToArrayString, updateKeypairPath, updatePrivateKey, readKeypairPath } = require("./utils");
const fs = require("fs");
require('dotenv').config()

function main() {
    if (process.env.KEYPAIR_PATH) {
        updateKeypairPath(process.env.KEYPAIR_PATH);
        console.log("> KEYPAIR_PATH updated in Anchor.toml");
    }

    if (process.env.PRIVATE_KEY && fs.existsSync(readKeypairPath())) {
        updatePrivateKey(readKeypairPath(), process.env.PRIVATE_KEY);
        console.log(`> PRIVATE_KEY updated in ${readKeypairPath()}`);
    }

    if (process.env.PROGRAM_PRIVATE_KEY && fs.existsSync("./target/deploy/pre_sale_pool-keypair.json")) {
        updatePrivateKey("./target/deploy/pre_sale_pool-keypair.json", process.env.PROGRAM_PRIVATE_KEY);
        console.log(`> PROGRAM_PRIVATE_KEY updated in ./target/deploy/pre_sale_pool-keypair.json`);
    }

}

main()