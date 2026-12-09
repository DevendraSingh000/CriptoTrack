


const API_KEY = "CG-5LkmiJqibd5T3uK5hdLUTnwh";
const API_BASE = "https://api.coingecko.com/api/v3";

let coins = [];
let watchlist = loadWatchlist();
let currentView = "dashboard";
let currentCurrency = "usd";
let searchTimer = null;
let searchRequestId = 0;
let isRefreshing = false;

const detailCache = new Map();

const coinList = document.getElementById("coinList");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const currencySelect = document.getElementById("currencySelect");
const refreshBtn = document.getElementById("refreshBtn");
const statusMessage = document.getElementById("statusMessage");
const detailModal = document.getElementById("detailModal");
const detailContent = document.getElementById("detailContent");

const summaryElements = {
  marketCap: document.getElementById("totalMarketCap"),
  marketChange: document.getElementById("marketChange"),
  activeCoins: document.getElementById("activeCoins")
};


// LOAD WATCHLIST
function loadWatchlist() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("watchlist") || "[]"
    );

    return Array.isArray(saved)
      ? saved.filter(id => typeof id === "string")
      : [];

  } catch {
    return [];
  }
}


// Save Witchlist
function saveWatchlist() {
  localStorage.setItem(
    "watchlist",
    JSON.stringify(watchlist)
  );
}


// API Header
function apiHeaders() {
  return {
    "x-cg-demo-api-key": API_KEY.trim()
  };
}


// API FETCH FUNCTION
async function apiFetch(endpoint) {

  const response = await fetch(
    `${API_BASE}${endpoint}`,
    {
      headers: apiHeaders()
    }
  );

  if (!response.ok) {

    let message = `CoinGecko API error (${response.status})`;
    
    try {
      const errorData = await response.json();

      message =
        errorData.error ||
        errorData.status?.error_message ||
        message;

    } catch {}

    if (response.status === 429) {
      message = "API rate limit reached. Please try again later.";
    }

    throw new Error(message);
  }

  return response.json();
}


// CURRENCY FORMATTER
function formatCurrency(
  value,
  currency = currentCurrency,
  compact = false
) {

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return new Intl.NumberFormat(
    currency === "inr" ? "en-IN" : "en-US",
    {
      style: "currency",
      currency: currency.toUpperCase(),
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact
        ? 2
        : Math.abs(Number(value)) < 1
          ? 8
          : 2
    }
  ).format(Number(value));
}


// NUMBER FORMATTER
function formatNumber(value) {

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0
  }).format(Number(value));
}


// PERCENTAGE FORMATTER
function formatPercent(value) {

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  const number = Number(value);

  return `${number > 0 ? "+" : ""}${number.toFixed(2)}%`;
}


// STATUS MESSAGE
function setStatus(message = "", type = "info") {

  statusMessage.textContent = message;

  statusMessage.classList.toggle(
    "hidden",
    !message
  );

  statusMessage.className =
    "mb-4 rounded-xl border p-4 text-sm " +
    (
      type === "error"
        ? "border-red-500/30 bg-red-500/10 text-red-300"
        : "border-slate-700 bg-slate-900 text-slate-300"
    ) +
    (message ? "" : " hidden");
}


// LOADING STATE
function setLoading(
  isLoading,
  message = "Loading market data..."
) {

  if (isLoading) {

    coinList.innerHTML = `
      <tr>
        <td colspan="6"
          class="px-5 py-12 text-center text-slate-400">

          <i class="fa-solid fa-spinner fa-spin mr-2 text-emerald-400"></i>
          ${message}

        </td>
      </tr>
    `;

  }
}


// GLOBAL MARKET SUMMARY
async function fetchGlobalStats() {

  const data = await apiFetch("/global");

  const globalData = data.data;

  const marketCap =
    globalData.total_market_cap?.[currentCurrency];

  const marketChange =
    globalData.market_cap_change_percentage_24h_usd;

  // BOX 1
  summaryElements.marketCap.textContent =
    formatCurrency(
      marketCap,
      currentCurrency,
      true
    );

  // BOX 2
  summaryElements.marketChange.textContent =
    formatPercent(marketChange);

  summaryElements.marketChange.className =
    "mt-3 text-2xl font-bold " +
    (
      Number(marketChange) >= 0
        ? "text-green-400"
        : "text-red-400"
    );

  // BOX 3
  summaryElements.activeCoins.textContent =
    formatNumber(
      globalData.active_cryptocurrencies
    );
}


// FETCH TOP 20 COINS
async function fetchTopCoins() {

  const params = new URLSearchParams({

    vs_currency: currentCurrency,
    order: "market_cap_desc",
    per_page: "20",
    page: "1",
    sparkline: "false",
    price_change_percentage: "24h"

  });

  return apiFetch(
    `/coins/markets?${params}`
  );
}


// FETCH COINS USING IDS
async function fetchCoinsByIds(ids) {

  if (!ids.length) {
    return [];
  }

  const params = new URLSearchParams({

    vs_currency: currentCurrency,
    ids: ids.join(","),
    order: "market_cap_desc",
    per_page: "250",
    page: "1",
    sparkline: "false",
    price_change_percentage: "24h"

  });

  return apiFetch(
    `/coins/markets?${params}`
  );
}


// INITIAL DATA
async function loadInitialData() {

  setLoading(true);
  setStatus("");

  const results = await Promise.allSettled([

    fetchTopCoins(),
    fetchGlobalStats()

  ]);

  if (results[0].status === "fulfilled") {

    coins = results[0].value;

    renderCoins();

  } else {

    coins = [];

    renderCoins();

    setStatus(
      `Could not load coin prices: ${results[0].reason.message}`,
      "error"
    );

  }

  if (results[1].status === "rejected") {

    summaryElements.marketCap.textContent = "Unavailable";
    summaryElements.marketChange.textContent = "Unavailable";
    summaryElements.activeCoins.textContent = "Unavailable";

    if (results[0].status === "fulfilled") {

      setStatus(
        `Market summary could not load: ${results[1].reason.message}`,
        "error"
      );

    }
  }
}


// SORT COINS
function getSortedCoins(list) {

  const sorted = [...list];

  switch (sortSelect.value) {

    case "price-high":

      sorted.sort(
        (a, b) =>
          (b.current_price ?? 0) -
          (a.current_price ?? 0)
      );

      break;


    case "price-low":

      sorted.sort(
        (a, b) =>
          (a.current_price ?? 0) -
          (b.current_price ?? 0)
      );

      break;


    case "change-high":

      sorted.sort(
        (a, b) =>
          (b.price_change_percentage_24h ?? -Infinity) -
          (a.price_change_percentage_24h ?? -Infinity)
      );

      break;


    case "change-low":

      sorted.sort(
        (a, b) =>
          (a.price_change_percentage_24h ?? Infinity) -
          (b.price_change_percentage_24h ?? Infinity)
      );

      break;


    case "marketcap-high":

      sorted.sort(
        (a, b) =>
          (b.market_cap ?? 0) -
          (a.market_cap ?? 0)
      );

      break;


    case "marketcap-low":

      sorted.sort(
        (a, b) =>
          (a.market_cap ?? 0) -
          (b.market_cap ?? 0)
      );

      break;


    default:

      sorted.sort(
        (a, b) =>
          (a.market_cap_rank ?? Infinity) -
          (b.market_cap_rank ?? Infinity)
      );

  }

  return sorted;
}


// RENDER COINS
function renderCoins() {

  coinList.innerHTML = "";

  const displayCoins = getSortedCoins(coins);

  document.getElementById("resultCount").textContent =
    `${displayCoins.length} ${
      displayCoins.length === 1 ? "coin" : "coins"
    }`;


  // EMPTY STATE
  if (!displayCoins.length) {

    const message =
      currentView === "watchlist" &&
      !searchInput.value.trim()

        ? "Your watchlist is empty. Star coins to save them here."

        : "No coins found. Try another name or symbol.";


    coinList.innerHTML = `
      <tr>
        <td colspan="6"
          class="px-5 py-10 text-center text-slate-400">

          ${message}

        </td>
      </tr>
    `;

    return;
  }


  const fragment =
    document.createDocumentFragment();


  displayCoins.forEach((coin, index) => {

    const row = document.createElement("tr");

    row.dataset.coinId = coin.id;

    row.className =
      "group cursor-pointer border-b border-slate-800 transition hover:bg-slate-800/70";


    // RANK
    const rank = document.createElement("td");

    rank.className =
      "px-5 py-4 text-slate-500";

    rank.textContent =
      coin.market_cap_rank ?? index + 1;


    // COIN NAME
    const coinCell = document.createElement("td");

    coinCell.className = "px-5 py-4";

    const coinWrap = document.createElement("div");

    coinWrap.className =
      "flex items-center gap-3";


    const image = document.createElement("img");

    image.src = coin.image || "";
    image.alt = `${coin.name} logo`;
    image.loading = "lazy";

    image.className =
      "h-8 w-8 rounded-full";


    const labels = document.createElement("div");

    const name = document.createElement("p");

    name.className = "font-medium text-white";
    name.textContent = coin.name;


    const symbol = document.createElement("p");

    symbol.className =
      "text-xs uppercase text-slate-500";

    symbol.textContent = coin.symbol;


    labels.append(name, symbol);

    coinWrap.append(image, labels);

    coinCell.append(coinWrap);


    // PRICE
    const price = document.createElement("td");

    price.className =
      "px-5 py-4 text-slate-300";

    price.textContent =
      formatCurrency(coin.current_price);


    // 24H CHANGE
    const change = document.createElement("td");

    const changeValue =
      Number(coin.price_change_percentage_24h);

    change.className =
      `px-5 py-4 font-medium ${
        changeValue >= 0
          ? "text-green-400"
          : "text-red-400"
      }`;

    change.textContent =
      formatPercent(
        coin.price_change_percentage_24h
      );


    // MARKET CAP
    const marketCap = document.createElement("td");

    marketCap.className =
      "px-5 py-4 text-slate-300";

    marketCap.textContent =
      formatCurrency(
        coin.market_cap,
        currentCurrency,
        true
      );


    // WATCHLIST
    const watchCell = document.createElement("td");

    watchCell.className = "px-5 py-4";

    const watchButton =
      document.createElement("button");

    const saved =
      watchlist.includes(coin.id);

    watchButton.type = "button";

    watchButton.setAttribute(
      "aria-label",
      saved
        ? `Remove ${coin.name} from watchlist`
        : `Add ${coin.name} to watchlist`
    );

    watchButton.className = saved
      ? "text-lg text-yellow-400 hover:text-yellow-300"
      : "text-lg text-slate-500 hover:text-yellow-400";

    watchButton.innerHTML =
      `<i class="${saved ? "fa-solid" : "fa-regular"} fa-star"></i>`;


    watchButton.addEventListener(
      "click",
      event => {

        event.stopPropagation();

        toggleWatchlist(coin.id);

      }
    );

    watchCell.append(watchButton);


    row.append(
      rank,
      coinCell,
      price,
      change,
      marketCap,
      watchCell
    );

    fragment.append(row);

  });


  coinList.append(fragment);

}


// TOGGLE WATCHLIST
function toggleWatchlist(coinId) {

  if (watchlist.includes(coinId)) {

    watchlist = watchlist.filter(
      id => id !== coinId
    );

  } else {

    watchlist.push(coinId);

  }

  saveWatchlist();

  if (
    currentView === "watchlist" &&
    !searchInput.value.trim()
  ) {

    loadWatchlistCoins();

  } else {

    renderCoins();

  }
}


// GLOBAL SEARCH
async function runGlobalSearch(query) {

  const requestId = ++searchRequestId;

  const cleanQuery = query.trim();

  if (!cleanQuery) {

    await loadCurrentView();

    return;
  }


  setLoading(
    true,
    `Searching all CoinGecko coins for "${cleanQuery}"...`
  );

  setStatus("");


  try {

    // SEARCH ALL COINGECKO COINS
    const searchData = await apiFetch(
      `/search?query=${encodeURIComponent(cleanQuery)}`
    );

    if (requestId !== searchRequestId) {
      return;
    }


    const matches =
      (searchData.coins || []).slice(0, 25);


    if (!matches.length) {

      coins = [];

      renderCoins();

      return;
    }


    const ids =
      matches.map(coin => coin.id);


    // FETCH MARKET DATA FOR SEARCH RESULTS
    const marketCoins =
      await fetchCoinsByIds(ids);


    if (requestId !== searchRequestId) {
      return;
    }


    // PRESERVE SEARCH RELEVANCE
    const byId = new Map(
      marketCoins.map(coin => [coin.id, coin])
    );

    coins = ids
      .map(id => byId.get(id))
      .filter(Boolean);


    renderCoins();

  } catch (error) {

    if (requestId !== searchRequestId) {
      return;
    }

    coins = [];

    renderCoins();

    setStatus(
      `Search failed: ${error.message}`,
      "error"
    );

  }

}


// LOAD WATCHLIST COINS
async function loadWatchlistCoins() {

  if (!watchlist.length) {

    coins = [];

    renderCoins();

    return;
  }


  setLoading(
    true,
    "Loading your watchlist..."
  );


  try {

    coins = await fetchCoinsByIds(watchlist);

    renderCoins();

  } catch (error) {

    coins = [];

    renderCoins();

    setStatus(
      `Could not load watchlist: ${error.message}`,
      "error"
    );

  }

}


// LOAD CURRENT VIEW
async function loadCurrentView() {

  const query = searchInput.value.trim();

  if (query) {

    await runGlobalSearch(query);

    return;
  }

  setStatus("");

  if (currentView === "watchlist") {

    await loadWatchlistCoins();

  } else {

    await loadInitialData();

  }

}


// ACTIVE NAVIGATION
function setActiveView(view) {

  currentView = view;

  const dashboard =
    view === "dashboard";


  ["dashboardBtn", "mobileDashboardBtn"].forEach(id => {

    const element =
      document.getElementById(id);

    if (element) {

      element.className = dashboard

        ? "nav-link flex w-full items-center gap-3 rounded-xl bg-emerald-500/10 px-4 py-3 text-left text-emerald-400"

        : "nav-link flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-slate-400 hover:bg-slate-900";

    }

  });


  ["watchlistBtn", "mobileWatchlistBtn"].forEach(id => {

    const element =
      document.getElementById(id);

    if (element) {

      element.className = !dashboard

        ? "nav-link flex w-full items-center gap-3 rounded-xl bg-emerald-500/10 px-4 py-3 text-left text-emerald-400"

        : "nav-link flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-slate-400 hover:bg-slate-900";

    }

  });


  document.getElementById("sectionTitle").textContent =
    dashboard
      ? "Market Overview"
      : "My Watchlist";


  document.getElementById("sectionSubtitle").textContent =
    dashboard
      ? "Top 20 cryptocurrencies by market cap"
      : "Your saved coins";


  document.getElementById("searchHint")
    .classList.toggle("hidden", !dashboard);


  searchInput.value = "";

  loadCurrentView();

}


// CREATE DETAIL STAT CARD
function createStat(label, value) {

  const card = document.createElement("div");

  card.className =
    "rounded-xl border border-slate-800 bg-slate-800/40 p-5";


  const heading = document.createElement("p");

  heading.className =
    "text-sm text-slate-400";

  heading.textContent = label;


  const text = document.createElement("p");

  text.className =
    "mt-3 break-words text-lg font-semibold text-white";

  text.textContent = value;


  card.append(heading, text);

  return card;

}


// COIN DETAILS
async function openCoinDetails(coinId) {

  detailModal.classList.remove("hidden");
  detailModal.classList.add("flex");


  detailContent.innerHTML = `
    <div class="py-12 text-center text-slate-400">

      <i class="fa-solid fa-spinner fa-spin mr-2 text-emerald-400"></i>
      Loading coin details...

    </div>
  `;


  try {

    let data = detailCache.get(coinId);


    if (!data) {

      data = await apiFetch(
        `/coins/${encodeURIComponent(coinId)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`
      );

      detailCache.set(coinId, data);

    }


    const market =
      data.market_data || {};


    const currentPrice =
      market.current_price?.[currentCurrency];


    const change24h =
      market.price_change_percentage_24h;


    const description =
      (data.description?.en || "Description not available.")
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();


    detailContent.innerHTML = "";


    // HEADER
    const header = document.createElement("div");

    header.className =
      "mb-7 flex items-center gap-4";


    const img = document.createElement("img");

    img.src = data.image?.large || "";
    img.alt = `${data.name} logo`;

    img.className =
      "h-16 w-16 rounded-full bg-slate-800 p-2";


    const info = document.createElement("div");


    const name = document.createElement("h3");

    name.className =
      "text-2xl font-bold";

    name.textContent = data.name;


    const symbol = document.createElement("p");

    symbol.className =
      "mt-1 text-sm uppercase text-slate-400";

    symbol.textContent = data.symbol;


    info.append(name, symbol);

    header.append(img, info);


    // PRICE SECTION
    const priceBox = document.createElement("div");

    priceBox.className =
      "mb-7 rounded-2xl border border-slate-800 bg-slate-800/50 p-6";


    const priceLabel = document.createElement("p");

    priceLabel.className =
      "text-sm text-slate-400";

    priceLabel.textContent = "Current Price";


    const price = document.createElement("h2");

    price.className =
      "mt-2 text-3xl font-bold";

    price.textContent =
      formatCurrency(currentPrice);


    const change = document.createElement("p");

    change.className =
      `mt-3 font-semibold ${
        Number(change24h) >= 0
          ? "text-green-400"
          : "text-red-400"
      }`;

    change.textContent =
      `24h Change: ${formatPercent(change24h)}`;


    priceBox.append(
      priceLabel,
      price,
      change
    );


    // STATISTICS
    const statsTitle = document.createElement("h4");

    statsTitle.className =
      "mb-4 text-lg font-semibold";

    statsTitle.textContent =
      "Market Statistics";


    const stats = document.createElement("div");

    stats.className =
      "mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3";


    stats.append(

      createStat(
        "Market Cap",
        formatCurrency(
          market.market_cap?.[currentCurrency],
          currentCurrency,
          true
        )
      ),

      createStat(
        "24h High",
        formatCurrency(
          market.high_24h?.[currentCurrency]
        )
      ),

      createStat(
        "24h Low",
        formatCurrency(
          market.low_24h?.[currentCurrency]
        )
      ),

      createStat(
        "24h Volume",
        formatCurrency(
          market.total_volume?.[currentCurrency],
          currentCurrency,
          true
        )
      ),

      createStat(
        "Market Cap Rank",
        data.market_cap_rank
          ? `#${formatNumber(data.market_cap_rank)}`
          : "—"
      ),

      createStat(
        "Circulating Supply",
        market.circulating_supply
          ? formatNumber(market.circulating_supply)
          : "—"
      )

    );


    // DESCRIPTION
    const descriptionBox =
      document.createElement("div");

    descriptionBox.className =
      "rounded-2xl border border-slate-800 bg-slate-800/30 p-5";


    const descriptionTitle =
      document.createElement("h4");

    descriptionTitle.className =
      "mb-3 text-lg font-semibold";

    descriptionTitle.textContent =
      `About ${data.name}`;


    const descriptionText =
      document.createElement("p");

    descriptionText.className =
      "text-sm leading-7 text-slate-400";

    descriptionText.textContent =
      description;


    descriptionBox.append(
      descriptionTitle,
      descriptionText
    );


    detailContent.append(
      header,
      priceBox,
      statsTitle,
      stats,
      descriptionBox
    );


  } catch (error) {

    detailContent.innerHTML = "";

    const errorText =
      document.createElement("p");

    errorText.className =
      "py-10 text-center text-red-300";

    errorText.textContent =
      `Failed to load coin details: ${error.message}`;

    detailContent.append(errorText);

  }

}


// CLOSE MODAL
function closeModal() {

  detailModal.classList.add("hidden");
  detailModal.classList.remove("flex");

}


// TABLE CLICK EVENT
coinList.addEventListener("click", event => {

  if (event.target.closest("button")) {
    return;
  }

  const row =
    event.target.closest("tr[data-coin-id]");

  if (row) {

    openCoinDetails(row.dataset.coinId);

  }

});


// CLOSE BUTTON
document.getElementById("closeDetailBtn")
  .addEventListener("click", closeModal);


// OUTSIDE CLICK
detailModal.addEventListener("click", event => {

  if (event.target === detailModal) {
    closeModal();
  }

});


// ESCAPE KEY
document.addEventListener("keydown", event => {

  if (
    event.key === "Escape" &&
    !detailModal.classList.contains("hidden")
  ) {

    closeModal();

  }

});


// GLOBAL SEARCH INPUT
searchInput.addEventListener("input", () => {

  clearTimeout(searchTimer);

  searchTimer = setTimeout(() => {

    const query = searchInput.value.trim();

    if (query) {

      document.getElementById("sectionSubtitle")
        .textContent = "Global CoinGecko search results";

      runGlobalSearch(query);

    } else {

      document.getElementById("sectionSubtitle")
        .textContent =
          currentView === "dashboard"
            ? "Top 20 cryptocurrencies by market cap"
            : "Your saved coins";

      loadCurrentView();

    }

  }, 450);

});


// SORT EVENT
sortSelect.addEventListener(
  "change",
  renderCoins
);


// CURRENCY CHANGE
currencySelect.addEventListener(
  "change",
  async () => {

    currentCurrency = currencySelect.value;

    detailCache.clear();

    await loadCurrentView();

    try {

      await fetchGlobalStats();

    } catch (error) {

      setStatus(
        `Could not update market summary: ${error.message}`,
        "error"
      );

    }

  }
);


// REFRESH BUTTON
refreshBtn.addEventListener(
  "click",
  async () => {

    if (isRefreshing) {
      return;
    }

    isRefreshing = true;

    refreshBtn.disabled = true;

    refreshBtn.innerHTML = `
      <i class="fa-solid fa-rotate fa-spin mr-1"></i>
      Refreshing...
    `;

    detailCache.clear();

    try {

      await loadCurrentView();

      await fetchGlobalStats();

    } catch (error) {

      setStatus(
        `Refresh failed: ${error.message}`,
        "error"
      );

    } finally {

      isRefreshing = false;

      refreshBtn.disabled = false;

      refreshBtn.innerHTML = `
        <i class="fa-solid fa-rotate mr-1"></i>
        Refresh
      `;

    }

  }
);


// DASHBOARD NAVIGATION
document.getElementById("dashboardBtn")
  .addEventListener(
    "click",
    () => setActiveView("dashboard")
  );


// WATCHLIST NAVIGATION
document.getElementById("watchlistBtn")
  .addEventListener(
    "click",
    () => setActiveView("watchlist")
  );


// MOBILE DASHBOARD
document.getElementById("mobileDashboardBtn")
  .addEventListener(
    "click",
    () => setActiveView("dashboard")
  );


// MOBILE WATCHLIST
document.getElementById("mobileWatchlistBtn")
  .addEventListener(
    "click",
    () => setActiveView("watchlist")
  );


// INITIALIZE APP
document.getElementById("searchHint")
  .classList.remove("hidden");

loadInitialData();

