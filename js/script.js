
let coins = [];

async function getCoins() {

    try {

        const url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1";

        const response = await fetch(url, {
            headers: {
                "x-cg-demo-api-key": API_KEY
            }
        });

        if (!response.ok) {
            throw new Error("Failed to fetch coin data");
        }

        const data = await response.json();

        coins = data;

        renderCoins();

    } catch (error) {

        console.log("Error:", error.message);

    }

}

function renderCoins() {

    const coinList = document.getElementById("coinList");

    coinList.innerHTML = "";

    const rows = coins.map((coin) => {

        const tr = document.createElement("tr");

        tr.className = "border-b group border-gray-100 hover:bg-gray-50 transition";

        const nameTd = document.createElement("td");
        nameTd.className = "px-6 py-4";

        const coinBox = document.createElement("div");
        coinBox.className = "flex items-center gap-3";

        const img = document.createElement("img");
        img.src = coin.image;
        img.alt = coin.name;
        img.className = "w-8 h-8";

        const nameBox = document.createElement("div");

        const name = document.createElement("p");
        name.textContent = coin.name;
        name.className = "font-medium text-gray-300 group-hover:text-gray-800 transition";

        const symbol = document.createElement("p");
        symbol.textContent = coin.symbol.toUpperCase();
        symbol.className = "text-xs text-gray-500";

        nameBox.append(name, symbol);
        coinBox.append(img, nameBox);
        nameTd.append(coinBox);

        const priceTd = document.createElement("td");
        priceTd.className = "px-6 py-4 font-medium text-gray-400 group-hover:text-gray-800 transition";

        priceTd.textContent = "$" + coin.current_price.toLocaleString("en-US");

        const changeTd = document.createElement("td");
        changeTd.className = "px-6 py-4 font-medium";

        const change = coin.price_change_percentage_24h;
        console.log(change);

        changeTd.textContent = change + "%";

        if (change >= 0) {
            changeTd.className += " text-green-600";
        } else {
            changeTd.className += " text-red-500";
        }

        const marketCapTd = document.createElement("td");
        marketCapTd.className = "px-6 py-4 text-gray-700";
        marketCapTd.textContent = "$" + coin.market_cap.toLocaleString("en-US");

        tr.append(nameTd, priceTd, changeTd, marketCapTd);

        return tr;

    });

    coinList.append(...rows);

}

getCoins();
