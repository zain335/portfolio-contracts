
const { retrieveKey } = require("./utils");
const fs = require("fs");
require('dotenv').config()

function main() {
    if (process.env.KEYPAIR_PATH) {
        console.log("Retrieved Key:", retrieveKey(process.env.KEYPAIR_PATH));
    }
}

main()