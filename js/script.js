

async function getCoins() {

    try {

        const url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1";

        const response = await fetch(url, {
            headers: {
                "api-key": API_KEY
            }
        });

        if (!response.ok) {
            throw new Error("Failed to fetch coin data");
        }

        const data = await response.json();

        console.log(data);

    } catch (error) {

        console.log("Error:", error.message);

    }

}

getCoins();
