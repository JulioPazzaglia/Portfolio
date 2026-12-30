import { chessPuzzles } from "./chessPuzzles";

const START_DATE = "2026-12-30";
const TIME_ZONE = "America/Argentina/Buenos_Aires";
const DAY_MS = 24 * 60 * 60 * 1000;

function getDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find(
    (part) => part.type === "year"
  ).value;

  const month = parts.find(
    (part) => part.type === "month"
  ).value;

  const day = parts.find(
    (part) => part.type === "day"
  ).value;

  return `${year}-${month}-${day}`;
}

function getDayDifference(from, to) {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);

  return Math.floor((end - start) / DAY_MS);
}

export function getCurrentPuzzleIndex(date = new Date()) {
  const today = getDateKey(date);

  const elapsedDays = getDayDifference(
    START_DATE,
    today
  );

  return Math.max(
    0,
    Math.min(elapsedDays, chessPuzzles.length - 1)
  );
}

export function getPuzzleDate(index) {
  const date = new Date(`${START_DATE}T00:00:00Z`);

  date.setUTCDate(date.getUTCDate() + index);

  return date.toISOString().slice(0, 10);
}

export function getDailyChallenge(date = new Date()) {
  const index = getCurrentPuzzleIndex(date);

  return {
    index,
    puzzle: chessPuzzles[index],
    date: getPuzzleDate(index),
  };
}

export function formatChallengeDate(dateKey) {
  const [, month, day] = dateKey.split("-");

  return `${day} / ${month}`;
}