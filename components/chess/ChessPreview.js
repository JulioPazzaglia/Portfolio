"use client";

import { useSyncExternalStore } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";

import { chessPuzzles } from "../../data/chessPuzzles";
import { getCurrentPuzzleIndex } from "../../data/dailyChessPuzzle";

import WindowFrame from "../ui/WindowFrame";
import Button from "../ui/Button";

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

function getServerPuzzleIndex() {
  return null;
}

function getSquareStyles(puzzle) {
  if (!puzzle) return {};

  const target = new Chess(puzzle.targetFen);

  if (!target.isCheck()) return {};

  const king = target
    .board()
    .flat()
    .find(
      (piece) =>
        piece?.type === "k" &&
        piece.color === target.turn()
    );

  return king
    ? {
        [king.square]: {
          backgroundColor: "#d8481e99",
        },
      }
    : {};
}

export default function ChessPreview() {
  const puzzleIndex = useSyncExternalStore(
    subscribeToDailyChallenge,
    getCurrentPuzzleIndex,
    getServerPuzzleIndex
  );

  const puzzle =
    puzzleIndex === null
      ? null
      : chessPuzzles[puzzleIndex];

  const squareStyles = getSquareStyles(puzzle);

  return (
    <section
      id="minigames"
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pb-16 sm:px-8 sm:pb-24"
    >
      <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">
        Minijuegos
      </h2>

      <div className="mt-10">
        <WindowFrame title="chess-rewind.exe">

          <div className="grid items-center gap-8 md:grid-cols-[1fr_280px]">

            {/* Presentación */}

            <div className="flex flex-col items-start gap-4">

              <h3 className="font-display text-3xl font-bold sm:text-4xl">
                Chess Rewind
              </h3>

              <p className="max-w-md leading-relaxed text-muted">
                El ajedrez a la inversa. Controlá ambos colores
                y reconstruí jaques mates de partidas históricas
                en la menor cantidad de movimientos posibles.
              </p>

              <Button
                href="/games/chess-rewind"
                variant="accent"
              >
                Jugar →
              </Button>

            </div>

            {/* Vista previa del desafío diario */}

            <div className="mx-auto aspect-square w-full max-w-[280px] border-3 border-line">

              {puzzle ? (
                <Chessboard
                  key={puzzle.id}
                  options={{
                    id: "chess-preview",
                    position: puzzle.targetFen,

                    allowDragging: false,
                    allowDrawingArrows: false,

                    animationDurationInMs: 0,
                    showNotation: false,

                    squareStyles,

                    lightSquareStyle: {
                      backgroundColor: "#f4f2ec",
                    },

                    darkSquareStyle: {
                      backgroundColor: "#9e998d",
                    },
                  }}
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-panel">
                  <p className="font-mono text-xs text-muted">
                    Cargando desafío...
                  </p>
                </div>
              )}

            </div>

          </div>

        </WindowFrame>
      </div>
    </section>
  );
}