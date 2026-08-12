const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

const board = [
  { id: 0, name: 'GO', type: 'start', amount: 200 },
  { id: 1, name: 'Jl. Diponegoro', type: 'property', price: 120, rent: 10 },
  { id: 2, name: 'Jl. P. Antasari', type: 'property', price: 100, rent: 8 },
  { id: 3, name: 'Dana Umum', type: 'community', amount: 200 },
  { id: 4, name: 'Jl. Teuku Umar', type: 'property', price: 100, rent: 9 },
  { id: 5, name: 'Tantangang', type: 'challenge' },
  { id: 6, name: 'Jl. Kapten Muslim', type: 'property', price: 220, rent: 18 },
  { id: 7, name: 'Studi Kasus', type: 'study' },
  { id: 8, name: 'Jl. Pahlawan', type: 'property', price: 220, rent: 18 },
  { id: 9, name: 'Jl. Ngagel', type: 'property', price: 240, rent: 20 },
  { id: 10, name: 'Penjara', type: 'jail' },
  { id: 11, name: 'Jl. Manyar', type: 'property', price: 260, rent: 22 },
  { id: 12, name: 'Kesempatan Perdagangan', type: 'chance' },
  { id: 13, name: 'Jl. Asia Afrika', type: 'property', price: 300, rent: 26 },
  { id: 14, name: 'Jl. Palembang', type: 'property', price: 280, rent: 24 },
  { id: 15, name: 'Studi Kasus', type: 'study' },
  { id: 16, name: 'Jl. Merdeka Utara', type: 'property', price: 300, rent: 35 },
  { id: 17, name: 'Perusahaan Listrik', type: 'utility', price: 150, rent: 75 },
  { id: 18, name: 'Berangkat', type: 'goToJail' },
  { id: 19, name: 'Jl. Veteran', type: 'property', price: 260, rent: 22 }
];

const challengeCards = [
  { id: 'c1', title: 'Bayar Biaya Publikasi', description: 'Bayar biaya lingkungan bank 150', amount: -150 },
  { id: 'c2', title: 'Hadiah Karya', description: 'Dapat bonus 200 dari dana umum', amount: 200 },
  { id: 'c3', title: 'Konsultasi Sosial', description: 'Bayar 100 untuk dukungan proyek', amount: -100 }
];

const studyCards = [
  { id: 's1', title: 'Studi Kasus Pelanggan', description: 'Menerima bonus efisiensi 100 dari bank', amount: 100 },
  { id: 's2', title: 'Penelitian Masyarakat', description: 'Bayar 200 untuk pengembangan strategi', amount: -200 },
  { id: 's3', title: 'Analisis Pasar', description: 'Dapat hadiah pertumbuhan 150', amount: 150 }
];

const pieces = [
  { key: 'zeus', label: 'Zeus' },
  { key: 'auguste', label: 'Auguste' },
  { key: 'buku', label: 'Buku' },
  { key: 'bank', label: 'Bank' },
  { key: 'ide', label: 'Ide' },
  { key: 'dunia', label: 'Dunia' }
];

const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

const state = {
  players: [null, null],
  spectators: 0,
  turn: 0,
  board,
  history: [],
  dice: null
};

function formatPublicState() {
  return {
    players: state.players,
    spectators: state.spectators,
    turn: state.turn,
    board: state.board,
    history: state.history.slice(-20),
    dice: state.dice
  };
}

function resetGame() {
  state.players = [null, null];
  state.spectators = 0;
  state.turn = 0;
  state.history = [];
  state.dice = null;
}

function createPlayer(name, role, token, color, socketId) {
  return {
    name,
    role,
    token,
    color,
    socketId,
    position: 0,
    money: 1500,
    ownedProperties: [],
    inJail: false,
    turnsCompleted: 0,
    lapCount: 0,
    active: true
  };
}

function nextTurn() {
  state.turn = (state.turn + 1) % 2;
  state.dice = null;
}

function drawCard(deck) {
  const index = Math.floor(Math.random() * deck.length);
  return deck[index];
}

function getProperty(square) {
  return state.board.find((item) => item.id === square);
}

function handleSquare(player, squareId) {
  const square = getProperty(squareId);
  if (!square) return { event: 'none' };

  if (square.type === 'start') {
    player.money += square.amount;
    return { event: 'collect', amount: square.amount, description: 'Dapat 200 dari GO' };
  }

  if (square.type === 'community') {
    player.money += square.amount;
    return { event: 'community', amount: square.amount, description: 'Dana Umum: Dapat bonus 200' };
  }

  if (square.type === 'challenge' && player.lapCount >= 1) {
    const card = drawCard(challengeCards);
    player.money += card.amount;
    return { event: 'challenge', card };
  }

  if (square.type === 'study' && player.lapCount >= 2) {
    const card = drawCard(studyCards);
    player.money += card.amount;
    return { event: 'study', card };
  }

  if (square.type === 'jail') {
    player.inJail = true;
    return { event: 'jail', description: 'Anda berada di penjara! Lewati giliran berikutnya.' };
  }

  if (square.type === 'goToJail') {
    player.position = 10;
    player.inJail = true;
    return { event: 'goToJail', description: 'Masuk penjara dari Berangkat!' };
  }

  if (square.type === 'property') {
    if (!square.owner) {
      if (player.money >= square.price) {
        square.owner = player.name;
        player.ownedProperties.push(square.id);
        player.money -= square.price;
        return { event: 'buy', property: square };
      }
      return { event: 'property', description: `Tidak cukup uang untuk membeli ${square.name}.` };
    }
    if (square.owner !== player.name) {
      const rent = square.rent;
      player.money -= rent;
      return { event: 'payRent', amount: rent, owner: square.owner, property: square };
    }
    return { event: 'propertyOwned', description: `Anda sudah memiliki ${square.name}.` };
  }

  if (square.type === 'chance') {
    const amount = 100;
    player.money += amount;
    return { event: 'chance', amount, description: 'Kesempatan Perdagangan: Tambah 100' };
  }

  return { event: 'none' };
}

io.on('connection', (socket) => {
  socket.emit('state', formatPublicState());

  socket.on('join', (payload) => {
    const { name, role, token, color } = payload;
    const existingPlayerIndex = state.players.findIndex((player) => player && player.socketId === socket.id);

    if (existingPlayerIndex !== -1) {
      socket.emit('joinResult', { success: false, message: 'Anda sudah bergabung.' });
      return;
    }

    if (role === 'spectator') {
      state.spectators += 1;
      socket.emit('joinResult', { success: true, role, state: formatPublicState() });
      state.history.push(`${name} bergabung sebagai Spectator.`);
      io.emit('state', formatPublicState());
      return;
    }

    const playerIndex = role === 'player1' ? 0 : 1;
    if (state.players[playerIndex] && state.players[playerIndex].active) {
      socket.emit('joinResult', { success: false, message: `${role} sudah terisi.` });
      return;
    }

    const player = createPlayer(name, role, token, color, socket.id);
    state.players[playerIndex] = player;
    state.history.push(`${name} bergabung sebagai ${role}.`);
    io.emit('joinResult', { success: true, role, state: formatPublicState() });
    io.emit('state', formatPublicState());
  });

  socket.on('rollDice', () => {
    const playerIndex = state.players.findIndex((p) => p && p.socketId === socket.id);
    const player = state.players[playerIndex];

    if (playerIndex !== state.turn) {
      socket.emit('actionError', 'Bukan giliran Anda.');
      return;
    }
    if (!player || player.inJail) {
      if (player) {
        player.inJail = false;
        nextTurn();
        state.history.push(`${player.name} melewatkan giliran karena penjara.`);
        io.emit('state', formatPublicState());
      }
      return;
    }

    const dice = Math.floor(Math.random() * 6) + 1;
    state.dice = dice;
    state.history.push(`${player.name} melempar dadu dan mendapat ${dice}.`);
    player.position = (player.position + dice) % state.board.length;
    if (player.position + board.length - dice >= board.length) {
      player.lapCount += 1;
      player.money += 200;
      state.history.push(`${player.name} melewati GO dan menerima 200.`);
    }

    const result = handleSquare(player, player.position);
    if (result.event === 'buy') {
      state.history.push(`${player.name} membeli ${result.property.name} seharga ${result.property.price}.`);
    } else if (result.event === 'payRent') {
      state.history.push(`${player.name} membayar sewa ${result.amount} ke ${result.owner}.`);
    } else if (result.event === 'community') {
      state.history.push(result.description);
    } else if (result.event === 'challenge' || result.event === 'study') {
      state.history.push(`${player.name} menarik kartu ${result.event}.`);
    } else if (result.event === 'jail' || result.event === 'goToJail') {
      state.history.push(result.description);
    } else if (result.event === 'chance') {
      state.history.push(result.description);
    }

    io.emit('diceResult', { dice, playerIndex, position: player.position, event: result });
    io.emit('state', formatPublicState());
    nextTurn();
    io.emit('state', formatPublicState());
  });

  socket.on('disconnect', () => {
    const playerIndex = state.players.findIndex((p) => p && p.socketId === socket.id);
    if (playerIndex !== -1) {
      const player = state.players[playerIndex];
      state.history.push(`${player.name} (Player ${playerIndex + 1}) keluar.`);
      state.players[playerIndex] = null;
      state.turn = state.turn === playerIndex ? 0 : state.turn;
      io.emit('state', formatPublicState());
      return;
    }
    if (state.spectators > 0) {
      state.spectators -= 1;
      io.emit('state', formatPublicState());
    }
  });
});

server.listen(PORT, () => {
  console.log(`Monosociety server running on http://localhost:${PORT}`);
});
