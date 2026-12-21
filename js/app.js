/* MYITCHELL'S JUICE JOINT
   THE MIDNIGHT LOUNGE — APP ENGINE
*/

(() => {
  "use strict";

  const games = window.JJ_GAMES || [];
  const wallet = window.JJ_WALLET;
  const jokes = window.JJ_JOKES;

  const $ = (selector) => document.querySelector(selector);

  function money(value) {
    return "$" + Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function updateWallet() {
    if (!wallet) return;

    const balance = money(wallet.getBalance());
    const vault = money(wallet.getVault());

    document.querySelectorAll(
      "#jj-wallet-balance, [data-jj-balance]"
    ).forEach(el => el.textContent = balance);

    document.querySelectorAll(
      "#jj-vault-balance, [data-jj-vault]"
    ).forEach(el => el.textContent = vault);
  }

  function gameCard(game) {
    const available = game.status === "live";

    return `
      <article class="jj-game-card" data-game="${game.id}">
        <div class="jj-game-art" data-game-title="${game.name}" data-game-type="${game.type || game.category}">
          <img
            src="${game.image}"
            alt="${game.name}"
            loading="lazy"
            onerror="this.style.display='none';this.parentElement.classList.add('jj-art-missing')"
          >
          <span class="jj-game-status">
            ${available ? "PLAY NOW" : "COMING SOON"}
          </span>
        </div>
        <div class="jj-game-info">
          <h3>${game.name}</h3>
          <p>${game.type || game.category}</p>
          <p class="jj-game-description">${game.description || ""}</p>
          <button
            class="jj-game-button"
            ${available ? "" : "disabled"}
            data-launch="${game.id}"
          >
            ${available ? "ENTER GAME" : "COMING SOON"}
          </button>
        </div>
      </article>
    `;
  }

  function renderGames() {
    const featured = $("#jj-featured-games");
    const lobby = $("#jj-casino-lobby");

    if (featured) {
      featured.innerHTML = games.filter(game => game.featured)
        .map(gameCard).join("");
    }

    if (lobby) {
      lobby.innerHTML = `
        <div class="jj-game-grid">
          ${games.map(gameCard).join("")}
        </div>
      `;
    }
  }

  function renderNavigation() {
    const sidebar = $("#jj-sidebar");
    if (!sidebar || !window.JJ_NAVIGATION) return;

    const nav = sidebar.querySelector(
      "[data-jj-navigation]"
    );

    if (!nav) return;

    nav.innerHTML = window.JJ_NAVIGATION.map(item => `
      <button
        class="jj-nav-item"
        data-section="${item.target}"
      >
        ${item.label}
      </button>
    `).join("");
  }

  function showJoke(category = "welcome") {
    const target = $("#jj-joke");
    if (!target || !jokes) return;

    target.textContent = jokes.get(category);
  }

  function navigate(target) {
    document.dispatchEvent(new CustomEvent("jj:navigate", {
      detail: { target }
    }));

    const heading = $("#jj-section-title");
    if (heading) {
      heading.textContent = target
        .replace(/-/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
    }

    showJoke("welcome");
  }

  function bindEvents() {
    document.addEventListener("click", event => {
      const navButton = event.target.closest("[data-section]");

      if (navButton) {
        navigate(navButton.dataset.section);
        return;
      }

      const gameButton = event.target.closest("[data-launch]");

      if (gameButton && !gameButton.disabled) {
        const gameId = gameButton.dataset.launch;

        document.dispatchEvent(new CustomEvent("jj:launchGame", {
          detail: { gameId }
        }));
      }
    });

    document.addEventListener("jj:walletUpdate", updateWallet);
    document.addEventListener("jj:navigate", event => {
      console.log("Midnight Lounge section:", event.detail.target);
    });
  }

  function start() {
    renderGames();
    renderNavigation();
    updateWallet();
    bindEvents();
    showJoke("welcome");

    console.log("MIDNIGHT LOUNGE ONLINE");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

})();
/* PROMPT 023 - GAME ARTWORK FALLBACK */

window.JJ_ARTWORK = {
  fallback: function(game) {
    const art = document.createElement("div");
    art.className = "jj-art-fallback";
    art.dataset.game = game.id;
    art.innerHTML = `
      <span class="jj-art-fallback-icon">✦</span>
      <strong>${game.name}</strong>
      <small>${game.type}</small>
    `;
    return art;
  },

  prepare: function(container, game) {
    const img = container.querySelector("img");

    if (!img) {
      container.appendChild(this.fallback(game));
      return;
    }

    img.alt = game.name + " game artwork";
    img.loading = "lazy";

    img.onerror = () => {
      img.style.display = "none";

      if (!container.querySelector(".jj-art-fallback")) {
        container.appendChild(this.fallback(game));
      }
    };
  }
};

console.log("JJ ARTWORK SYSTEM READY");
/* PROMPT 024 - FEATURED GAME INTEGRATION */

function renderGames() {
  const featured = document.getElementById("jj-featured-games");
  const lobby = document.getElementById("jj-casino-lobby");

  if (!featured || !lobby) return;

  const games = window.JJ_GAMES || [];

  const featuredGames = games.filter(
    game => game.featured
  );

  featured.innerHTML = featuredGames
    .map(game => gameCard(game, true))
    .join("");

  lobby.innerHTML = `
    <div class="jj-game-grid">
      ${games.map(game => gameCard(game)).join("")}
    </div>
  `;

  featured.querySelectorAll(".jj-game-art").forEach((art, index) => {
    window.JJ_ARTWORK?.prepare(art, featuredGames[index]);
  });

  lobby.querySelectorAll(".jj-game-card").forEach((card, index) => {
    const art = card.querySelector(".jj-game-art");
    if (art) window.JJ_ARTWORK?.prepare(art, games[index]);
  });
}
/* PROMPT 027 - GAME CATEGORY FILTERS */

function JJ_setupGameFilters() {
  const lobby = document.getElementById("jj-casino-lobby");
  if (!lobby || lobby.querySelector(".jj-game-filters")) return;

  const categories = ["All Games", "Slots", "Table Games"];

  const filters = document.createElement("div");
  filters.className = "jj-game-filters";

  categories.forEach(category => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category;
    button.dataset.category = category;

    if (category === "All Games") {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      filters.querySelectorAll("button").forEach(item => {
        item.classList.toggle("active", item === button);
      });

      lobby.querySelectorAll(".jj-game-card").forEach(card => {
        const game = window.JJ_GAMES.find(item =>
          card.textContent.includes(item.name)
        );

        card.hidden = !!game &&
          category !== "All Games" &&
          game.category !== category;
      });
    });

    filters.appendChild(button);
  });

  lobby.prepend(filters);
}

document.addEventListener("DOMContentLoaded", JJ_setupGameFilters);

/* PROMPT 028 - CASINO GAME SEARCH */

function JJ_setupGameSearch() {
  const lobby = document.getElementById("jj-casino-lobby");
  if (!lobby || lobby.querySelector(".jj-game-search")) return;

  const search = document.createElement("input");

  search.className = "jj-game-search";
  search.type = "search";
  search.placeholder = "Search games...";
  search.setAttribute("aria-label", "Search casino games");

  search.addEventListener("input", () => {
    const query = search.value.trim().toLowerCase();

    lobby.querySelectorAll(".jj-game-card").forEach(card => {
      const game = window.JJ_GAMES.find(item =>
        card.textContent.includes(item.name)
      );

      if (!game) return;

      const searchable = [
        game.name,
        game.category,
        game.type,
        game.description
      ].join(" ").toLowerCase();

      card.hidden = !searchable.includes(query);
    });
  });

  const filters = lobby.querySelector(".jj-game-filters");

  if (filters) {
    filters.insertAdjacentElement("afterend", search);
  } else {
    lobby.prepend(search);
  }
}

document.addEventListener("DOMContentLoaded", JJ_setupGameSearch);
/* PROMPT 029 - GAME FAVORITES */

window.JJ_FAVORITES = {
  get: function() {
    try {
      return JSON.parse(
        localStorage.getItem("jj_favorite_games") || "[]"
      );
    } catch {
      return [];
    }
  },

  has: function(id) {
    return this.get().includes(id);
  },

  toggle: function(id) {
    const favorites = this.get();

    const updated = favorites.includes(id)
      ? favorites.filter(item => item !== id)
      : [...favorites, id];

    localStorage.setItem(
      "jj_favorite_games",
      JSON.stringify(updated)
    );

    document.dispatchEvent(
      new CustomEvent("jj:favoritesUpdate", {
        detail: { favorites: updated }
      })
    );

    return updated;
  }
};

console.log("JJ FAVORITES SYSTEM READY");
/* PROMPT 030 - CONNECT GAME FAVORITES */

function JJ_addFavoriteButtons() {
  if (!window.JJ_FAVORITES) return;

  document.querySelectorAll(".jj-game-card").forEach(card => {
    const game = window.JJ_GAMES.find(item =>
      card.textContent.includes(item.name)
    );

    if (!game || card.querySelector(".jj-favorite-button")) return;

    const button = document.createElement("button");

    button.type = "button";
    button.className = "jj-favorite-button";
    button.setAttribute("aria-label", "Toggle favorite");

    function update() {
      const active = window.JJ_FAVORITES.has(game.id);

      button.classList.toggle("active", active);
      button.textContent = active ? "★" : "☆";
      button.setAttribute(
        "aria-pressed",
        String(active)
      );
    }

    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();

      window.JJ_FAVORITES.toggle(game.id);
      update();
    });

    card.appendChild(button);
    update();
  });
}

document.addEventListener(
  "DOMContentLoaded",
  JJ_addFavoriteButtons
);

document.addEventListener(
  "jj:favoritesUpdate",
  JJ_addFavoriteButtons
);
/* PROMPT 031 - RECENTLY PLAYED */

window.JJ_RECENT = {
  get: function() {
    try {
      return JSON.parse(
        localStorage.getItem("jj_recent_games") || "[]"
      );
    } catch {
      return [];
    }
  },

  add: function(id) {
    const games = this.get().filter(item => item !== id);

    games.unshift(id);

    const updated = games.slice(0, 12);

    localStorage.setItem(
      "jj_recent_games",
      JSON.stringify(updated)
    );

    document.dispatchEvent(
      new CustomEvent("jj:recentUpdate", {
        detail: { games: updated }
      })
    );

    return updated;
  },

  clear: function() {
    localStorage.removeItem("jj_recent_games");

    document.dispatchEvent(
      new CustomEvent("jj:recentUpdate", {
        detail: { games: [] }
      })
    );
  }
};

console.log("JJ RECENT GAMES READY");
/* PROMPT 032 - GAME LAUNCH TRACKING */

document.addEventListener("jj:launchGame", function(event) {
  const gameId = event.detail?.gameId ||
                 event.detail?.id;

  if (!gameId || !window.JJ_RECENT) return;

  window.JJ_RECENT.add(gameId);

  console.log("RECENT GAME UPDATED:", gameId);
});

/* Track launch buttons directly */

document.addEventListener("click", function(event) {
  const button = event.target.closest("[data-launch]");

  if (!button) return;

  const gameId = button.dataset.launch;

  if (!gameId || !window.JJ_RECENT) return;

  window.JJ_RECENT.add(gameId);
});
