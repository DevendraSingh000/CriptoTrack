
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

function renderCoins(data = coins) {
    const coinList = document.getElementById("coinList");
    coinList.innerHTML = "";

    const rows = data.map((coin, index) => {
        const tr = document.createElement("tr");
        tr.className = "border-b group border-gray-100 hover:bg-gray-50 transition";

        const numberTd = document.createElement("td");
        numberTd.className = "px-6 py-4 text-gray-500";
        numberTd.textContent = index + 1;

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
        priceTd.className = "px-6 py-4 text-gray-400 group-hover:text-gray-800";
        priceTd.textContent = "$" + coin.current_price.toLocaleString("en-US");



        const changeTd = document.createElement("td");
        changeTd.className = "px-6 py-4 group-hover:text-gray-800";

        const change = coin.price_change_percentage_24h;
        changeTd.textContent = change.toFixed(2) + "%";

        changeTd.className += change >= 0
            ? " text-green-600"
            : " text-red-500";

        const marketCapTd = document.createElement("td");
        marketCapTd.className = "px-6 py-4 text-gray-400 group-hover:text-gray-800";
        marketCapTd.textContent = "$" + coin.market_cap.toLocaleString("en-US");

        const watchlistTd = document.createElement("td");
        watchlistTd.className = "px-6 py-4 ";

        const watchBtn = document.createElement("button");
        watchBtn.className = "fa-regular fa-star text-md text-center text-gray-400 hover:text-yellow-400";
        watchlistTd.append(watchBtn);
        tr.append(numberTd, nameTd, priceTd, changeTd, marketCapTd, watchlistTd);

        return tr;
    });

    coinList.append(...rows);
}

const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("input", function () {
    const searchValue = searchInput.value.toLowerCase();

    const filteredCoins = coins.filter((coin) => {
        return (
            coin.name.toLowerCase().includes(searchValue) ||
            coin.symbol.toLowerCase().includes(searchValue)
        );
    });
    if (filteredCoins.length === 0) {
        coinList.innerHTML = `<tr><td colspan="4" class="text-center py-5 text-gray-400">No coins found!</td></tr>`;
        return;
    }
    renderCoins(filteredCoins);
});

getCoins();
