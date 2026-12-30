import { Chess } from "chess.js";
import generatedChessPuzzles from "./generatedChessPuzzles.json";

const MIN_PUZZLE_PLIES = 4;
const MAX_PUZZLE_PLIES = 7;

const games = [
  {
    id: "boden",
    title: "Mate de Boden",
    players: "Schulder vs. Boden",
    year: "1853",
    plies: 4,
    moves: "e4 e5 Nf3 d6 c3 f5 Bc4 Nf6 d4 fxe4 dxe5 exf3 exf6 Qxf6 gxf3 Nc6 f4 Bd7 Be3 O-O-O Nd2 Re8 Qf3 Bf5 O-O-O d5 Bxd5 Qxc3+ bxc3 Ba3#",
  },
  {
    id: "opera",
    title: "La partida de la Ópera",
    players: "Morphy vs. Brunswick e Isouard",
    year: "1858",
    plies: 5,
    moves: "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#",
  },
  {
    id: "immortal",
    title: "La Inmortal",
    players: "Anderssen vs. Kieseritzky",
    year: "1851",
    plies: 7,
    moves: "e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Qxa1+ Ke2 Bxg1 e5 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#",
  },
  {
    id: "century",
    title: "La partida del siglo",
    players: "Byrne vs. Fischer",
    year: "1956",
    plies: 6,
    moves: "Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#",
  },
  {
    id: "polish-immortal",
    title: "La Inmortal polaca",
    players: "Glucksberg vs. Najdorf",
    year: "c. 1930",
    plies: 7,
    moves: "d4 f5 c4 Nf6 Nc3 e6 Nf3 d5 e3 c6 Bd3 Bd6 O-O O-O Ne2 Nbd7 Ng5 Bxh2+ Kh1 Ng4 f4 Qe8 g3 Qh5 Kg2 Bg1 Nxg1 Qh2+ Kf3 e5 dxe5 Ndxe5+ fxe5 Nxe5+ Kf4 Ng6+ Kf3 f4 exf4 Bg4+ Kxg4 Ne5+ fxe5 h5#",
  },
  {
    id: "king-hunt",
    title: "La caza del rey",
    players: "Edward Lasker vs. Thomas",
    year: "1912",
    plies: 6,
    moves: "d4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 Kd2#",
  },
];

function extractPuzzle(game) {
  const chess = new Chess();

  // Reconstruir la partida histórica completa.
  game.moves.trim().split(/\s+/).forEach((move) => {
    chess.move(move);
  });

  // Verificar que termine en jaque mate.
  if (!chess.isCheckmate()) {
    throw new Error(`Invalid puzzle: ${game.id}`);
  }

  const history = chess.history({ verbose: true });

  // Verificar la longitud solicitada.
  if (!Number.isInteger(game.plies)) {
    throw new Error(`Invalid puzzle length: ${game.id}`);
  }

  // Limitar la longitud al rango permitido.
  const plies = Math.min(
    MAX_PUZZLE_PLIES,
    Math.max(MIN_PUZZLE_PLIES, game.plies)
  );

  if (history.length < plies) {
    throw new Error(`Not enough moves: ${game.id}`);
  }

  // Extraer los últimos movimientos de la partida.
  const solution = history.slice(-plies);

  return {
    id: game.id,
    title: game.title,
    players: game.players,
    year: game.year,

    startFen: solution[0].before,
    targetFen: chess.fen(),

    originalMoves: solution.length,
    solution: solution.map((move) => move.san),
  };
}

// Obtener la posición sin los contadores del FEN.
function positionKey(fen) {
  return fen.split(" ").slice(0, 2).join(" ");
}

// Eliminar desafíos que comparten una misma posición objetivo.
function removeDuplicates(puzzles) {
  const seenPositions = new Set();

  return puzzles.filter((puzzle) => {
    const key = positionKey(puzzle.targetFen);

    if (seenPositions.has(key)) {
      return false;
    }

    seenPositions.add(key);

    return true;
  });
}

// Repertorio seleccionado manualmente.
const manualPuzzles = games.map(extractPuzzle);

// Unificar ambos repertorios.
export const chessPuzzles = removeDuplicates([
  ...manualPuzzles,
  ...generatedChessPuzzles,
]);