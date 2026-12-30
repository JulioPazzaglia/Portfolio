"use client";

import {
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import { Chess } from "chess.js";
import { chessPuzzles } from "../../data/chessPuzzles";

import {
  getCurrentPuzzleIndex,
  getPuzzleDate,
  formatChallengeDate,
} from "../../data/dailyChessPuzzle";

import ChessBoard from "./ChessBoard";
import Button from "../ui/Button";
import WindowFrame from "../ui/WindowFrame";

// Actualizar el desafío vigente.
function subscribeToDailyChallenge(callback) {
  const interval = window.setInterval(
    callback,
    30_000
  );

  window.addEventListener("focus", callback);
  document.addEventListener(
    "visibilitychange",
    callback
  );

  return () => {
    window.clearInterval(interval);

    window.removeEventListener(
      "focus",
      callback
    );

    document.removeEventListener(
      "visibilitychange",
      callback
    );
  };
}

// Evitar diferencias entre servidor y navegador.
function getServerPuzzleIndex() {
  return null;
}

function positionKey(fen) {
  return fen.split(" ").slice(0, 2).join(" ");
}

function checkStyles(game) {
  if (!game.isCheck()) return {};

  const king = game
    .board()
    .flat()
    .find(
      (piece) =>
        piece?.type === "k" &&
        piece.color === game.turn()
    );

  return king
    ? {
        [king.square]: {
          backgroundColor: "#d8481e99",
        },
      }
    : {};
}

function sameMove(playerMove, originalMove) {
  if (!playerMove || !originalMove) return false;

  return (
    playerMove.from === originalMove.from &&
    playerMove.to === originalMove.to &&
    playerMove.color === originalMove.color &&
    playerMove.piece === originalMove.piece &&
    playerMove.promotion === originalMove.promotion
  );
}

function getResultMessage(
  moveCount,
  originalCount,
  exactMatch
) {
  if (moveCount < originalCount) {
    return "¡Felicidades! Replicaste la posición en menos movimientos.";
  }

  if (exactMatch) {
    return "¡Felicidades! Replicaste la partida original.";
  }

  if (moveCount === originalCount) {
    return "¡Felicidades! Replicaste la posición en la misma cantidad de movimientos.";
  }

  return "¡Felicidades! Replicaste la posición. Ahora intentá igualar la partida original.";
}

function StatCard({
  label,
  children,
  className = "",
}) {
  return (
    <div
      className={`min-w-0 border-3 border-line bg-panel px-3 py-2 ${className}`}
    >
      <p className="font-mono text-[10px] uppercase tracking-wide text-muted">
        {label}
      </p>

      <div className="mt-1 font-display text-xl font-bold">
        {children}
      </div>
    </div>
  );
}

function OriginalHistory({
  originalMoves,
  playerHistory,
  revealAll,
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-sm font-medium sm:text-base">
      {originalMoves.map((move, index) => {
        const revealed =
          revealAll || index < playerHistory.length;

        const matches = sameMove(
          playerHistory[index],
          move
        );

        return (
          <span
            key={index}
            className="inline-flex shrink-0 items-center gap-2"
          >
            {index > 0 && (
              <span className="text-muted">-</span>
            )}

            <span
              className={`min-w-[5ch] text-center ${
                matches
                  ? "text-green-700 dark:text-green-400"
                  : revealed
                    ? "text-ink"
                    : "text-muted"
              }`}
              title={
                matches
                  ? "Coincide con la partida original"
                  : undefined
              }
            >
              {revealed ? move.san : "_____"}
            </span>
          </span>
        );
      })}
    </div>
  );
}

function GameSession({ puzzle }) {
  const [moves, setMoves] = useState([]);
  const [selected, setSelected] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const [showSolution, setShowSolution] =
    useState(false);

  const [
    showCompletedHistory,
    setShowCompletedHistory,
  ] = useState(false);

  const game = useMemo(() => {
    const chess = new Chess(puzzle.startFen);

    moves.forEach((move) => chess.move(move));

    return chess;
  }, [puzzle, moves]);

  const target = useMemo(
    () => new Chess(puzzle.targetFen),
    [puzzle]
  );

  const originalMoves = useMemo(() => {
    const chess = new Chess(puzzle.startFen);

    return puzzle.solution.map((move) =>
      chess.move(move)
    );
  }, [puzzle]);

  const solved =
    game.isCheckmate() &&
    positionKey(game.fen()) ===
      positionKey(puzzle.targetFen);

  const finished = game.isGameOver();

  const history = game.history({
    verbose: true,
  });

  const exactMatch =
    history.length === originalMoves.length &&
    originalMoves.every((move, index) =>
      sameMove(history[index], move)
    );

  const resultMessage = getResultMessage(
    moves.length,
    originalMoves.length,
    exactMatch
  );

  function commitMove(move) {
    setMoves((previous) => [
      ...previous,
      {
        from: move.from,
        to: move.to,
        ...(move.promotion
          ? { promotion: move.promotion }
          : {}),
      },
    ]);

    setSelected(null);
    setPromotion(null);
  }

  function attemptMove(from, to) {
    if (!from || !to || finished || promotion) {
      return false;
    }

    const candidates = game
      .moves({
        square: from,
        verbose: true,
      })
      .filter((move) => move.to === to);

    if (candidates.length === 0) return false;

    if (candidates.length > 1) {
      setPromotion(candidates);
      return false;
    }

    commitMove(candidates[0]);
    return true;
  }

  function handleSquareClick({ square }) {
    if (finished || promotion) return;

    if (square === selected) {
      setSelected(null);
      return;
    }

    const piece = game.get(square);

    if (piece?.color === game.turn()) {
      setSelected(square);
    } else if (selected) {
      attemptMove(selected, square);
    }
  }

  function undo() {
    setMoves((previous) =>
      previous.slice(0, -1)
    );

    setSelected(null);
    setPromotion(null);
    setShowCompletedHistory(false);
  }

  function reset() {
    setMoves([]);
    setSelected(null);
    setPromotion(null);
    setShowSolution(false);
    setShowCompletedHistory(false);
  }

  function toggleSolution() {
    if (finished) {
      setShowCompletedHistory(
        (previous) => !previous
      );
    } else {
      setShowSolution((previous) => !previous);
    }
  }

  const squareStyles = checkStyles(game);

  if (selected) {
    squareStyles[selected] = {
      boxShadow: "inset 0 0 0 4px #d8481e",
    };

    game
      .moves({
        square: selected,
        verbose: true,
      })
      .forEach((move) => {
        squareStyles[move.to] = {
          backgroundColor: "#d8481e44",
        };
      });
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">

      {/* Estadísticas y partida original */}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[110px_125px_minmax(0,1fr)]">

        <StatCard label="Turno">
          {finished
            ? "Fin"
            : game.turn() === "w"
              ? "Blancas"
              : "Negras"}
        </StatCard>

        <StatCard label="Movimientos">
          {moves.length}
        </StatCard>

        <StatCard
          label="Partida original"
          className="col-span-2 lg:col-span-1"
        >
          <div aria-live="polite">

            {solved && !showCompletedHistory ? (

              <p className="text-sm font-bold leading-snug text-green-700 dark:text-green-400 sm:text-base">
                {resultMessage}
              </p>

            ) : finished && !showCompletedHistory ? (

              <p className="text-sm font-medium leading-snug text-accent">
                La partida terminó en una posición distinta.
                Deshacé un movimiento para continuar.
              </p>

            ) : (

              <OriginalHistory
                originalMoves={originalMoves}
                playerHistory={history}
                revealAll={showSolution || finished}
              />

            )}

          </div>
        </StatCard>

      </div>

      {/* Tableros */}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">

        <div className="order-2 min-w-0 lg:order-1">
          <ChessBoard
            id="player-board"
            title="player.exe"
            position={game.fen()}
            interactive={!finished && !promotion}
            squareStyles={squareStyles}
            onPieceDrop={({
              sourceSquare,
              targetSquare,
            }) =>
              attemptMove(sourceSquare, targetSquare)
            }
            onSquareClick={handleSquareClick}
            canDragPiece={({ square }) =>
              Boolean(
                square &&
                  game.get(square)?.color === game.turn()
              )
            }
          />
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <ChessBoard
            id="target-board"
            title="target.exe"
            position={puzzle.targetFen}
            squareStyles={checkStyles(target)}
          />
        </div>

      </div>

      {/* Promoción */}

      {promotion && (
        <WindowFrame
          title="promotion.exe"
          contentClassName="!p-4 sm:!p-4"
        >
          <p className="mb-3">Elegí una pieza:</p>

          <div className="flex flex-wrap gap-3">
            {promotion.map((move) => (
              <Button
                key={move.promotion}
                onClick={() => commitMove(move)}
              >
                {{
                  q: "Dama",
                  r: "Torre",
                  b: "Alfil",
                  n: "Caballo",
                }[move.promotion]}
              </Button>
            ))}

            <Button
              variant="secondary"
              onClick={() => setPromotion(null)}
            >
              Cancelar
            </Button>

          </div>
        </WindowFrame>
      )}

      {/* Controles */}

      <div className="flex flex-wrap items-center gap-3">

        <Button
          variant="secondary"
          onClick={undo}
          disabled={!moves.length}
          className="!px-4 !py-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
        >
          Deshacer
        </Button>

        <Button
          variant="secondary"
          onClick={reset}
          className="!px-4 !py-2"
        >
          Reiniciar
        </Button>

        <Button
          variant="secondary"
          onClick={toggleSolution}
          className="!px-4 !py-2"
        >
          {finished
            ? showCompletedHistory
              ? "Ver resultado"
              : "Ver partida original"
            : showSolution
              ? "Ocultar solución"
              : "Ver solución"}
        </Button>

      </div>

      {/* Referencia de la partida histórica */}

      {finished && (
        <p className="font-mono text-xs text-muted">
          {puzzle.players} · {puzzle.year}
        </p>
      )}

    </div>
  );
}

export default function ChessGame() {

  // Índice del desafío vigente.
  const currentPuzzleIndex = useSyncExternalStore(
    subscribeToDailyChallenge,
    getCurrentPuzzleIndex,
    getServerPuzzleIndex
  );

  // null significa que estamos jugando el desafío vigente.
  const [
    selectedPuzzleIndex,
    setSelectedPuzzleIndex,
  ] = useState(null);

  const puzzleIndex =
    currentPuzzleIndex === null
      ? null
      : Math.min(
          selectedPuzzleIndex ?? currentPuzzleIndex,
          currentPuzzleIndex
        );

  const puzzle =
    puzzleIndex === null
      ? null
      : chessPuzzles[puzzleIndex];

  const challengeDate =
    puzzleIndex === null
      ? "-- / --"
      : formatChallengeDate(
          getPuzzleDate(puzzleIndex)
        );

  function previousPuzzle() {
    if (puzzleIndex === null || puzzleIndex <= 0) {
      return;
    }

    setSelectedPuzzleIndex(puzzleIndex - 1);
  }

  function nextPuzzle() {
    if (
      puzzleIndex === null ||
      currentPuzzleIndex === null ||
      puzzleIndex >= currentPuzzleIndex
    ) {
      return;
    }

    const nextIndex = puzzleIndex + 1;

    setSelectedPuzzleIndex(
      nextIndex === currentPuzzleIndex
        ? null
        : nextIndex
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">

      {/* Encabezado */}

      <WindowFrame
        title="daily-rewind.exe"
        contentClassName="gap-2 !p-4 sm:!p-4"
      >

        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          Chess Rewind
        </h1>

        <p className="max-w-3xl text-sm leading-relaxed text-muted">
          Controlá ambos colores y reconstruí el jaque mate
          de la posición objetivo en la menor cantidad de
          movimientos posibles.
        </p>

        <div className="flex items-center justify-between gap-3">

          <p className="font-mono text-xs uppercase tracking-wide">
            Desafío {challengeDate}
          </p>

          <div className="flex shrink-0 gap-3">

            <Button
              variant="secondary"
              aria-label="Desafío anterior"
              disabled={
                puzzleIndex === null ||
                puzzleIndex === 0
              }
              className="!px-4 !py-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              onClick={previousPuzzle}
            >
              ←
            </Button>

            <Button
              variant="secondary"
              aria-label="Desafío siguiente"
              disabled={
                puzzleIndex === null ||
                puzzleIndex >= currentPuzzleIndex
              }
              className="!px-4 !py-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              onClick={nextPuzzle}
            >
              →
            </Button>

          </div>

        </div>

      </WindowFrame>

      {puzzle ? (
        <GameSession
          key={puzzle.id}
          puzzle={puzzle}
        />
      ) : (
        <div className="flex min-h-[400px] items-center justify-center">
          <p className="font-mono text-sm text-muted">
            Cargando desafío...
          </p>
        </div>
      )}

    </div>
  );
}