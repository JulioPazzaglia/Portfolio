import { Chess } from "chess.js";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const STUDY_IDS = [
  "KxjqQ7zP",
  "eSvXUpbM",
  "daOPuS07",
  "emWIjAq0",
];

const MIN_PLIES = 4;
const MAX_PLIES = 7;

const REQUEST_DELAY = 10_000;
const RATE_LIMIT_DELAY = 65_000;
const MAX_ATTEMPTS = 3;

const OUTPUT_FILE = new URL(
  "../data/generatedChessPuzzles.json",
  import.meta.url
);

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function positionKey(fen) {
  return fen.split(" ").slice(0, 2).join(" ");
}

function splitPgn(content) {
  return content
    .split(/(?=^\[Event\s)/m)
    .map((pgn) => pgn.trim())
    .filter(Boolean);
}

// Extraer una etiqueta sin utilizar el parser de chess.js.
function readTag(pgn, tag) {
  const prefix = `[${tag} "`;

  const line = pgn
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.startsWith(prefix));

  if (!line || !line.endsWith('"]')) {
    return null;
  }

  return line
    .slice(prefix.length, -2)
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

// Eliminar etiquetas adicionales de Lichess.
function cleanPgn(pgn) {
  const fen = readTag(pgn, "FEN");

  const moves = pgn
    .split(/\r?\n/)
    .filter(
      (line) =>
        !/^\s*\[[A-Za-z0-9_]+\s+".*"\]\s*$/.test(line)
    )
    .join("\n")
    .trim();

  // Si la partida comienza desde una posición especial,
  // debemos conservar su FEN.
  if (fen) {
    return `[SetUp "1"]\n[FEN "${fen}"]\n\n${moves}`;
  }

  return moves;
}

function extractPuzzle(pgn, studyId, stats) {
  const chess = new Chess();

  // Parsear únicamente los movimientos y el FEN inicial.
  chess.loadPgn(cleanPgn(pgn));

  if (!chess.isCheckmate()) {
    stats.noCheckmate++;
    return null;
  }

  const white = readTag(pgn, "White");
  const black = readTag(pgn, "Black");

  if (!white || !black || white === "?" || black === "?") {
    stats.missingPlayers++;
    return null;
  }

  const history = chess.history({
    verbose: true,
  });

  if (history.length < MIN_PLIES) {
    stats.tooShort++;
    return null;
  }

  const targetFen = chess.fen();
  const key = positionKey(targetFen);

  const hash = createHash("sha256")
    .update(key)
    .digest("hex");

  const plies = Math.min(
    history.length,
    MIN_PLIES +
      (parseInt(hash.slice(0, 8), 16) %
        (MAX_PLIES - MIN_PLIES + 1))
  );

  const solution = history.slice(-plies);

  const date = readTag(pgn, "Date");

  const year =
    date?.match(/^\d{4}/)?.[0] ??
    "Fecha desconocida";

  const chapterUrl = readTag(pgn, "ChapterURL");

  return {
    id: `historical-${hash.slice(0, 12)}`,
    title: `${white} vs. ${black}`,
    players: `${white} vs. ${black}`,
    year,

    startFen: solution[0].before,
    targetFen,

    originalMoves: solution.length,
    solution: solution.map((move) => move.san),

    sourceUrl:
      chapterUrl ??
      `https://lichess.org/study/${studyId}`,
  };
}

function getRetryDelay(response, attempt) {
  const retryAfter = response.headers.get("retry-after");

  let serverDelay = 0;

  if (retryAfter) {
    const seconds = Number(retryAfter);

    serverDelay = Number.isFinite(seconds)
      ? seconds * 1000
      : Date.parse(retryAfter) - Date.now();
  }

  return Math.max(
    RATE_LIMIT_DELAY * attempt,
    Number.isFinite(serverDelay) ? serverDelay : 0
  );
}

async function importStudy(studyId) {
  const url =
    `https://lichess.org/api/study/${studyId}.pgn` +
    "?clocks=false&comments=false&variations=false";

  for (
    let attempt = 1;
    attempt <= MAX_ATTEMPTS;
    attempt++
  ) {
    console.log(
      `Descargando estudio: ${studyId} ` +
      `(intento ${attempt}/${MAX_ATTEMPTS})`
    );

    const response = await fetch(url);

    if (response.status === 429) {
      if (attempt === MAX_ATTEMPTS) {
        throw new Error(
          `Límite de solicitudes alcanzado: ${studyId}`
        );
      }

      const delay = getRetryDelay(response, attempt);

      console.log(
        `Rate limit alcanzado. Esperando ` +
        `${Math.ceil(delay / 1000)} segundos...`
      );

      await sleep(delay);

      continue;
    }

    if (!response.ok) {
      throw new Error(
        `Error descargando ${studyId}: ${response.status}`
      );
    }

    const content = await response.text();

    return splitPgn(content);
  }
}

async function loadExistingPuzzles() {
  try {
    const content = await readFile(
      OUTPUT_FILE,
      "utf8"
    );

    return JSON.parse(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

async function savePuzzles(puzzles) {
  await writeFile(
    OUTPUT_FILE,
    JSON.stringify(puzzles, null, 2) + "\n"
  );

  console.log(
    `Progreso guardado: ${puzzles.length} desafíos.`
  );
}

async function main() {
  const puzzles = await loadExistingPuzzles();

  const seenPositions = new Set(
    puzzles.map((puzzle) =>
      positionKey(puzzle.targetFen)
    )
  );

  const stats = {
    analyzed: 0,
    invalidPGN: 0,
    noCheckmate: 0,
    missingPlayers: 0,
    tooShort: 0,
    duplicates: 0,
    added: 0,
  };

  for (
    let index = 0;
    index < STUDY_IDS.length;
    index++
  ) {
    const studyId = STUDY_IDS[index];

    const games = await importStudy(studyId);

    console.log(
      `Partidas encontradas: ${games.length}`
    );

    stats.analyzed += games.length;

    let reportedError = false;

    for (const pgn of games) {
      try {
        const puzzle = extractPuzzle(
          pgn,
          studyId,
          stats
        );

        if (!puzzle) {
          continue;
        }

        const key = positionKey(puzzle.targetFen);

        if (seenPositions.has(key)) {
          stats.duplicates++;
          continue;
        }

        seenPositions.add(key);
        puzzles.push(puzzle);

        stats.added++;

        console.log(
          `✓ ${puzzle.players} (${puzzle.year})`
        );

      } catch (error) {
        stats.invalidPGN++;

        if (!reportedError) {
          console.log(
            "Error de interpretación:",
            error.message
          );

          console.log(
            "PGN limpio:",
            cleanPgn(pgn).slice(0, 500)
          );

          reportedError = true;
        }
      }
    }

    await savePuzzles(puzzles);

    if (index < STUDY_IDS.length - 1) {
      console.log(
        `Esperando ${REQUEST_DELAY / 1000} segundos...`
      );

      await sleep(REQUEST_DELAY);
    }
  }

  console.table({
    "Partidas analizadas": stats.analyzed,
    "PGN inválidos": stats.invalidPGN,
    "Sin jaque mate": stats.noCheckmate,
    "Sin jugadores identificados": stats.missingPlayers,
    "Demasiado cortas": stats.tooShort,
    "Duplicados": stats.duplicates,
    "Nuevos desafíos": stats.added,
    "Desafíos disponibles": puzzles.length,
  });

  console.log(
    "Repertorio guardado en data/generatedChessPuzzles.json"
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});