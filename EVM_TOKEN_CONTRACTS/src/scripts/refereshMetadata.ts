import axios from "axios"

let missedTokenIds = []
async function fetchAssetData(tokenId: number) {
  const endpoint = `https://testnets-api.opensea.io/api/v1/asset/0xFc42b5aE48018E2dCcF8E8C301161B839b74EA3c/${tokenId}/?force_update=true`

  try {
    const response: any = await axios.get(endpoint)
    console.log(`Metadata refreshed for Token ID: ${tokenId}`)
    // console.log(response.data); // Process the response data as needed
  } catch (error) {
    missedTokenIds.push(tokenId)
    // console.error(`Error fetching asset data for Token ID ${tokenId}:`);
  }
}

async function runScript() {
  const initArray = (end: number, start: number, step = 1) =>
    Array.from(
      { length: Math.ceil((end - start + 1) / step) },
      (_, i) => i * step + start
    )
  missedTokenIds = initArray(20000, 17001)

  do {
    const id: number | undefined = missedTokenIds.pop()
    if (id) {
      await fetchAssetData(id)
      await delayExecution(450)
    }
  } while (missedTokenIds.length !== 0)
}

function delayExecution(delay: number) {
  return new Promise((resolve) => setTimeout(resolve, delay))
}
runScript()
;[15235, 15548, 15582, 15585, 15591, 15607]
