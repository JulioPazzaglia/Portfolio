import ChessGame from "../../../components/chess/ChessGame";
import Button from "../../../components/ui/Button";

export const metadata = {
  title: "Chess Rewind — Julio Pazzaglia",
  description: "Reconstruí jaques mates de partidas históricas.",
};

export default function ChessRewindPage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-screen max-w-[980px] flex-col gap-4 px-4 py-4 sm:px-6"
    >
      <div>
        <Button href="/" variant="secondary">
          ← Portfolio
        </Button>
      </div>

      <ChessGame />
    </main>
  );
}