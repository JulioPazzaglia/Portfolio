"use client";

import { Chessboard } from "react-chessboard";
import WindowFrame from "../ui/WindowFrame";

export default function ChessBoard({
  id,
  title,
  position,
  interactive = false,
  onPieceDrop,
  onSquareClick,
  canDragPiece,
  squareStyles = {},
}) {
  return (
    <WindowFrame
      title={title}
      className="w-full min-w-0"
      contentClassName="items-center justify-center !p-3 sm:!p-4"
    >
      <div className="aspect-square w-full min-w-0 border-2 border-line">
        <Chessboard
          options={{
            id,
            position,
            allowDragging: interactive,
            allowDrawingArrows: interactive,

            onPieceDrop,
            onSquareClick,
            canDragPiece,
            squareStyles,

            animationDurationInMs: 150,

            lightSquareStyle: {
              backgroundColor: "#f4f2ec",
            },

            darkSquareStyle: {
              backgroundColor: "#9e998d",
            },
          }}
        />
      </div>
    </WindowFrame>
  );
}