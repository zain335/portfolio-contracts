const bs58 = require("bs58");
const fs = require("fs");

require('dotenv').config()

function privateKeyToArrayString(privateKey) {
    return JSON.stringify(Array.from(bs58.decode(privateKey)))
}

function updateKeypairPath(newPath) {
    let file = fs.readFileSync("./Anchor.toml").toString();
    file = file.replace(/wallet = [\s\S+]*?\n/, `wallet = "${newPath}"\n`);
    fs.writeFileSync("./Anchor.toml", file);
}

function updatePrivateKey(keypairPath, privateKey) {
    fs.writeFileSync(keypairPath, privateKeyToArrayString(privateKey));
}

function readKeypairPath() {
    let file = fs.readFileSync("./Anchor.toml").toString();
    const path = /wallet = ([\s\S+]*?)\n/.exec(file)[1]
    return path.slice(1, path.length - 1);
}

function retrieveKey(keypairPath) {
    let key = JSON.parse(fs.readFileSync(keypairPath).toString())
    return bs58.encode(key);
}

module.exports = { privateKeyToArrayString, updateKeypairPath, updatePrivateKey, readKeypairPath, retrieveKey }