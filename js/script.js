
let coins = [];

let watchlist = JSON.parse(localStorage.getItem("watchlist")) || [];
let currentView = "dashboard";

const coinList = document.getElementById("coinList");
const searchInput = document.getElementById("searchInput");


// GET COINS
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


// ACTIVE SIDEBAR
function updateActiveNav(activeBtn) {

    const navLinks = document.querySelectorAll(".nav-link");

    navLinks.forEach((link) => {

        link.classList.remove(
            "bg-emerald-500/10",
            "text-emerald-400"
        );

        link.classList.add("text-slate-400");
    });

    activeBtn.classList.remove("text-slate-400");

    activeBtn.classList.add(
        "bg-emerald-500/10",
        "text-emerald-400"
    );
}


// RENDER COINS
function renderCoins() {

    coinList.innerHTML = "";

    // Watchlist filtering
    let displayCoins = coins;

    if (currentView === "watchlist") {
        displayCoins = displayCoins.filter((coin) =>
            watchlist.some((item) => item.id === coin.id)
        );
    }

    // Search filtering
    const searchValue = searchInput.value.toLowerCase().trim();

    displayCoins = displayCoins.filter((coin) => {

        return (
            coin.name.toLowerCase().includes(searchValue) ||
            coin.symbol.toLowerCase().includes(searchValue)
        );
    });


    // Empty Watchlist Data
    if (displayCoins.length === 0) {

        const message = currentView === "watchlist"
            ? "Your watchlist is empty!"
            : "No coins found!";

        coinList.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-5 text-slate-400">
                    ${message}
                </td>
            </tr>
        `;

        return;
    }


    // Create rows
    const rows = displayCoins.map((coin, index) => {

        const tr = document.createElement("tr");

        tr.className = "border-b group border-slate-800 hover:bg-slate-800 transition";

        const numberTd = document.createElement("td");

        numberTd.className = "px-6 py-4 text-slate-500";
        numberTd.textContent = index + 1;


        // Coin name and image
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
        name.className = "font-medium text-white";

        const symbol = document.createElement("p");

        symbol.textContent = coin.symbol.toUpperCase();
        symbol.className = "text-xs text-slate-500";

        nameBox.append(name, symbol);
        coinBox.append(img, nameBox);
        nameTd.append(coinBox);


        // Price
        const priceTd = document.createElement("td");

        priceTd.className = "px-6 py-4 text-slate-300";

        priceTd.textContent = "$" + coin.current_price.toLocaleString("en-US");


        // 24 Hour Change
        const changeTd = document.createElement("td");

        const change = coin.price_change_percentage_24h ?? 0;

        changeTd.textContent = change.toFixed(2) + "%";

        changeTd.className = "px-6 py-4 " +
            (change >= 0 ? "text-green-400" : "text-red-400");


        // Market Cap
        const marketCapTd = document.createElement("td");

        marketCapTd.className = "px-6 py-4 text-slate-300";

        marketCapTd.textContent = "$" + coin.market_cap.toLocaleString("en-US");


        // Watchlist
        const watchlistTd = document.createElement("td");

        watchlistTd.className = "px-6 py-4";

        const watchBtn = document.createElement("button");

        const isAdded = watchlist.some(
            (item) => item.id === coin.id
        );

        watchBtn.className = isAdded
            ? "fa-solid fa-star text-yellow-400"
            : "fa-regular fa-star text-slate-400 hover:text-yellow-400";


        // Watchlist button event
        watchBtn.addEventListener("click", function (event) {

            event.stopPropagation();

            const isAdded = watchlist.some(
                (item) => item.id === coin.id
            );

            if (isAdded) {

                watchlist = watchlist.filter(
                    (item) => item.id !== coin.id
                );

            } else {

                watchlist.push(coin);
            }


            // Save to LocalStorage
            localStorage.setItem(
                "watchlist",
                JSON.stringify(watchlist)
            );

            renderCoins();
        });


        watchlistTd.append(watchBtn);


        // Append all cells
        tr.append(
            numberTd,
            nameTd,
            priceTd,
            changeTd,
            marketCapTd,
            watchlistTd
        );

        return tr;
    });


    coinList.append(...rows);
}


// SEARCH
searchInput.addEventListener("input", function () {

    renderCoins();
});


// DASHBOARD VIEW
document.getElementById("dashboardBtn").addEventListener("click", function (event) {

    event.preventDefault();

    currentView = "dashboard";

    updateActiveNav(this);

    document.getElementById("sectionTitle").textContent = "Market Overview";

    document.getElementById("sectionSubtitle").textContent = "Top cryptocurrencies";

    searchInput.value = "";

    renderCoins();
});


// WATCHLIST VIEW
document.getElementById("watchlistBtn").addEventListener("click", function (event) {

    event.preventDefault();

    currentView = "watchlist";

    updateActiveNav(this);

    document.getElementById("sectionTitle").textContent = "My Watchlist";

    document.getElementById("sectionSubtitle").textContent = "Your favorite coins";

    searchInput.value = "";

    renderCoins();
});



getCoins();
