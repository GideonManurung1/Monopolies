const socket = io();
const joinForm = document.getElementById('joinForm');
const roleSelect = document.getElementById('roleSelect');
const tokenSelect = document.getElementById('tokenSelect');
const colorSelect = document.getElementById('colorSelect');
const playerNameInput = document.getElementById('playerName');
const gameLayout = document.getElementById('gameLayout');
const boardElement = document.getElementById('board');
const playersPanel = document.getElementById('playersPanel');
const statusBox = document.getElementById('statusBox');
const rollButton = document.getElementById('rollButton');
const diceDisplay = document.getElementById('diceDisplay');
const historyContainer = document.getElementById('history');
const cardSlot = document.getElementById('cardSlot');
const cardMessage = document.getElementById('cardMessage');
const moneyAnimation = document.getElementById('moneyAnimation');
const diceArea = document.getElementById('diceArea');

const tokens = [
  { key: 'zeus', label: 'Zeus', icon: '⚡' },
  { key: 'auguste', label: 'Auguste', icon: '🧑‍🏫' },
  { key: 'buku', label: 'Buku', icon: '📚' },
  { key: 'bank', label: 'Bank', icon: '🏛️' },
  { key: 'ide', label: 'Ide', icon: '💡' },
  { key: 'dunia', label: 'Dunia', icon: '🌍' }
];

const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
let playerRole = null;
let joined = false;
let clientState = null;

function populateOptions() {
  tokenSelect.innerHTML = tokens.map((token) => `<option value="${token.key}">${token.label}</option>`).join('');
  colorSelect.innerHTML = colors.map((color) => `<option value="${color}">${color}</option>`).join('');
}

function createBoard(board) {
  boardElement.innerHTML = board.map((square) => {
    const priceText = square.price ? `Rp ${square.price}` : square.type === 'start' ? 'Dapat 200' : square.type === 'community' ? 'Dana' : '';
    return `
      <div class="square" data-square-id="${square.id}" id="square-${square.id}">
        <span><strong>${square.name}</strong></span>
        <span class="square-type">${square.type}</span>
        ${priceText ? `<span class="property-price">${priceText}</span>` : ''}
      </div>`;
  }).join('');
}

function renderPlayers(state) {
  playersPanel.innerHTML = state.players.map((player, index) => {
    if (!player) {
      return `<div class="player-card"><div class="player-head"><div class="player-avatar">${index + 1}</div><div><h3>Pemain ${index + 1}</h3><p>Belum bergabung</p></div></div></div>`;
    }
    const token = tokens.find((item) => item.key === player.token) || { icon: '●' };
    const active = state.turn === index ? 'active' : '';
    return `
      <div class="player-card ${active}">
        <div class="player-head">
          <div class="player-avatar" style="background:${player.color};">${token.icon}</div>
          <div>
            <h3>${player.name} (${player.role})</h3>
            <p>Uang: Rp ${player.money}</p>
          </div>
        </div>
        <div><strong>Posisi:</strong> ${state.board[player.position]?.name || 'Unknown'}</div>
        <div><strong>Kartu properti:</strong></div>
        <ul class="owned-property-list">
          ${player.ownedProperties.map((id) => `<li>${state.board.find((s) => s.id === id)?.name || 'Properti'}</li>`).join('')}
        </ul>
      </div>
    `;
  }).join('');
}

function renderStatus(state) {
  if (!joined) return;
  const currentTurn = state.players[state.turn];
  const turnText = currentTurn ? `${currentTurn.name} (${currentTurn.role})` : 'Menunggu pemain...';
  statusBox.innerHTML = `<strong>Giliran:</strong> ${turnText}<br><strong>Spectator:</strong> ${state.spectators}`;
}

function animateDice(value) {
  diceDisplay.textContent = value;
  diceDisplay.classList.add('dice-roll-animation');
  setTimeout(() => {
    diceDisplay.classList.remove('dice-roll-animation');
  }, 700);
}

function animateMoney(amount) {
  const popup = document.createElement('div');
  popup.className = 'money-popup';
  popup.textContent = amount > 0 ? `+Rp ${amount}` : `Rp ${amount}`;
  moneyAnimation.appendChild(popup);
  setTimeout(() => popup.remove(), 1400);
}

function highlightSquare(id) {
  const squareElement = document.getElementById(`square-${id}`);
  if (!squareElement) return;
  squareElement.classList.add('highlighted-square');
  setTimeout(() => squareElement.classList.remove('highlighted-square'), 1200);
}

function renderPieces(state) {
  document.querySelectorAll('.piece').forEach((element) => element.remove());
  state.players.forEach((player, index) => {
    if (!player) return;
    const squareElement = document.getElementById(`square-${player.position}`);
    if (!squareElement) return;
    const token = tokens.find((item) => item.key === player.token) || { icon: '●' };
    const piece = document.createElement('div');
    piece.className = 'piece';
    piece.style.background = player.color;
    piece.textContent = token.icon;
    piece.title = `${player.name}`;
    squareElement.appendChild(piece);
  });
}

function renderHistory(entries) {
  historyContainer.innerHTML = entries.slice().reverse().map((entry) => `<div class="history-item">${entry}</div>`).join('');
}

function updateCardSlot(cardData) {
  if (!cardData || cardData.event === 'none') {
    cardMessage.textContent = 'Tunggu giliran dan hentikan pada Tantangan atau Studi Kasus.';
    return;
  }

  if (cardData.event === 'community' || cardData.event === 'chance') {
    cardSlot.innerHTML = `<h3>${cardData.event === 'community' ? 'Dana Umum' : 'Kesempatan'}</h3><p>${cardData.description}</p>`;
    return;
  }

  if (cardData.event === 'buy') {
    cardSlot.innerHTML = `<h3>Beli Properti</h3><p>${cardData.property.name} berhasil dibeli.</p>`;
    return;
  }

  if (cardData.event === 'payRent') {
    cardSlot.innerHTML = `<h3>Bayar Sewa</h3><p>Bayar Rp ${cardData.amount} ke ${cardData.owner}.</p>`;
    return;
  }

  if (cardData.event === 'challenge' || cardData.event === 'study') {
    cardSlot.innerHTML = `
      <h3>${cardData.event === 'challenge' ? 'Kartu Tantangan' : 'Kartu Studi Kasus'}</h3>
      <p><strong>${cardData.card.title}</strong></p>
      <p>${cardData.card.description}</p>
      <p><strong>Uang:</strong> ${cardData.card.amount > 0 ? '+Rp ' + cardData.card.amount : 'Rp ' + cardData.card.amount}</p>
    `;
    return;
  }

  if (cardData.event === 'jail' || cardData.event === 'goToJail') {
    cardSlot.innerHTML = `<h3>Penjara</h3><p>${cardData.description || 'Anda masuk penjara, tunggu giliran berikutnya.'}</p>`;
    return;
  }

  cardMessage.textContent = 'Lihat efek kartu di sini.';
}

joinForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!playerNameInput.value.trim()) return;
  socket.emit('join', {
    name: playerNameInput.value.trim(),
    role: roleSelect.value,
    token: tokenSelect.value,
    color: colorSelect.value
  });
});

rollButton.addEventListener('click', () => {
  socket.emit('rollDice');
});

socket.on('joinResult', (result) => {
  if (!result.success) {
    alert(result.message || 'Gagal bergabung.');
    return;
  }

  joined = true;
  playerRole = result.role;
  gameLayout.classList.remove('hidden');
  joinForm.classList.add('hidden');
  if (playerRole === 'spectator') {
    diceArea.classList.add('hidden');
  }
  renderState(result.state);
});

socket.on('state', (state) => {
  clientState = state;
  if (!joined) return;
  renderState(state);
});

socket.on('diceResult', (data) => {
  animateDice(data.dice);
  highlightSquare(data.position);
  if (data.event.amount) {
    animateMoney(data.event.amount);
  }
  updateCardSlot(data.event);
});

socket.on('actionError', (message) => {
  alert(message);
});

function renderState(state) {
  createBoard(state.board);
  renderPlayers(state);
  renderStatus(state);
  renderHistory(state.history);
  renderPieces(state);
  if (playerRole === 'spectator') {
    diceArea.classList.add('hidden');
  } else {
    const myIndex = playerRole === 'player1' ? 0 : 1;
    rollButton.disabled = state.turn !== myIndex;
  }
  if (state.dice !== null) {
    diceDisplay.textContent = state.dice;
  }
}

populateOptions();
