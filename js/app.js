
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("gameGrid");

  window.JJ_GAMES.forEach(game => {
    const card = document.createElement("article");
    card.className = "game-card";

    card.innerHTML = `
      <span class="game-tag">${game.tag}</span>
      <h3>${game.name}</h3>
      <p>${game.description}</p>
      <button class="outline-btn">
        ${game.status === "BUILDING" ? "IN DEVELOPMENT" : "COMING SOON"}
      </button>
    `;

    grid.appendChild(card);
  });

  document.getElementById("menuBtn")
    .addEventListener("click", () => {
      document.getElementById("mainNav")
        .classList.toggle("open");
    });

  document.getElementById("addCredits")
    .addEventListener("click", () => {
      JJ_WALLET.demoAdd(1000);
      alert("1,000 demo credits added.");
    });

  document.getElementById("vaultBtn")
    .addEventListener("click", () => {
      const amount = Number(
        prompt("How many virtual credits would you like to vault?")
      );
      if(!Number.isFinite(amount) || amount <= 0) return;

      if(!JJ_WALLET.transferToVault(amount)){
        alert("Insufficient available credits.");
      }
    });

  document.getElementById("socialBtn")
    .addEventListener("click", () => {
      alert("The social lounge is coming in Phase 2.");
    });
});
