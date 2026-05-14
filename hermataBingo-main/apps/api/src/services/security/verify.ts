// src/main/verify.ts

export type BingoPattern =
  | "any_line"
  | "four_corners"
  | "blackout"
  | "coverall"
  | "large_diamond"
  | "outside_edge"
  | "frame"
  | "letter_t"
  | "letter_l"
  | "letter_x"
  | "cross"
  | "small_diamond";

export interface CalledNumber {
  number: number;
  letter: string;
  called_at?: string;
}

export interface CurrentNumber {
  number: number;
  letter: string;
}

export interface Pattern {
  id: string;
  name: string;
  description: string;
}

export interface GameState {
  id: number;
  pattern: BingoPattern;
  selectedCards: number[];
  called_numbers: CalledNumber[];
  active: boolean;
}

export interface VerificationResult {
  valid: boolean;
  reason?: string;
  winningPositions?: Array<[number, number]>;
  pattern?: string;
  debugInfo?: string;
  cardIndex?: number;
}

export function verifyCardWin(
  card: number[][],
  calledNumbers: CalledNumber[],
  pattern: BingoPattern
): VerificationResult {
  if (!card || card.length !== 5 || !card.every((row) => row.length === 5)) {
    return { valid: false, reason: "Invalid card format" };
  }

  if (!calledNumbers || calledNumbers.length === 0) {
    return { valid: false, reason: "No called numbers" };
  }

  const letterToCol: { [key: string]: number } = { B: 0, I: 1, N: 2, G: 3, O: 4 };
  const calledByCol: { [key: number]: Set<number> } = { 0: new Set(), 1: new Set(), 2: new Set(), 3: new Set(), 4: new Set() };

  calledNumbers.forEach((call) => {
    const col = letterToCol[call.letter.toUpperCase()];
    if (col !== undefined && call.number >= col * 15 + 1 && call.number <= col * 15 + 15) {
      calledByCol[col].add(call.number);
    }
  });

  let freeRow = 2, freeCol = 2; // Default center
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (card[r][c] === 0) { freeRow = r; freeCol = c; break; }
    }
  }

  const isMarked = (r: number, c: number): boolean => {
    if (r === freeRow && c === freeCol) return true;
    if (c < 0 || c >= 5 || r < 0 || r >= 5) return false;
    const val = card[r][c];
    return typeof val === "number" && calledByCol[c].has(val);
  };

  const normPattern = pattern.toLowerCase().replace(/[_\s]/g, '');

  switch (normPattern) {
    case "anyline": return checkAnyLine(isMarked);
    case "fourcorners": return checkFourCorners(isMarked);
    case "blackout":
    case "coverall": return checkBlackout(isMarked);
    case "largediamond": return checkLargeDiamond(isMarked);
    case "outsideedge":
    case "frame": return checkOutsideEdge(isMarked);
    case "lettert": return checkLetterT(isMarked);
    case "letterl": return checkLetterL(isMarked);
    case "letterx": return checkLetterX(isMarked);
    case "cross": return checkCross(isMarked);
    case "smalldiamond": return checkSmallDiamond(isMarked);
    default: return { valid: false, reason: "Unknown pattern" };
  }
}

function checkAnyLine(isMarked: (r: number, c: number) => boolean): VerificationResult {
  // Horizontal
  for (let r = 0; r < 5; r++) {
    if ([0, 1, 2, 3, 4].every(c => isMarked(r, c))) {
      return { valid: true, winningPositions: [0, 1, 2, 3, 4].map(c => [r, c]), pattern: "horizontal_line" };
    }
  }
  // Vertical
  for (let c = 0; c < 5; c++) {
    if ([0, 1, 2, 3, 4].every(r => isMarked(r, c))) {
      return { valid: true, winningPositions: [0, 1, 2, 3, 4].map(r => [r, c]), pattern: "vertical_line" };
    }
  }
  // Diagonals
  if ([0, 1, 2, 3, 4].every(i => isMarked(i, i))) {
    return { valid: true, winningPositions: [0, 1, 2, 3, 4].map(i => [i, i]), pattern: "diagonal_line" };
  }
  if ([0, 1, 2, 3, 4].every(i => isMarked(i, 4 - i))) {
    return { valid: true, winningPositions: [0, 1, 2, 3, 4].map(i => [i, 4 - i]), pattern: "diagonal_line" };
  }
  return { valid: false, reason: "No line" };
}

function checkFourCorners(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const pts: Array<[number, number]> = [[0, 0], [0, 4], [4, 0], [4, 4]];
  const ok = pts.every(([r, c]) => isMarked(r, c));
  return { valid: ok, winningPositions: ok ? pts : undefined, pattern: "four_corners" };
}

function checkBlackout(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const win: Array<[number, number]> = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (isMarked(r, c)) win.push([r, c]);
    }
  }
  return { valid: win.length === 25, winningPositions: win.length === 25 ? win : undefined, pattern: "blackout" };
}

function checkLargeDiamond(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const pts: Array<[number, number]> = [[0, 2], [1, 1], [1, 3], [2, 0], [2, 2], [2, 4], [3, 1], [3, 3], [4, 2]];
  const ok = pts.every(([r, c]) => isMarked(r, c));
  return { valid: ok, winningPositions: ok ? pts : undefined, pattern: "large_diamond" };
}

function checkOutsideEdge(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const pts: Array<[number, number]> = [
    [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [1, 4], [2, 0], [2, 4], [3, 0], [3, 4], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4]
  ];
  const ok = pts.every(([r, c]) => isMarked(r, c));
  return { valid: ok, winningPositions: ok ? pts : undefined, pattern: "outside_edge" };
}

function checkLetterT(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const pts: Array<[number, number]> = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 2], [3, 2], [4, 2]];
  const ok = pts.every(([r, c]) => isMarked(r, c));
  return { valid: ok, winningPositions: ok ? pts : undefined, pattern: "letter_t" };
}

function checkLetterL(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const pts: Array<[number, number]> = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4]];
  const ok = pts.every(([r, c]) => isMarked(r, c));
  return { valid: ok, winningPositions: ok ? pts : undefined, pattern: "letter_l" };
}

function checkLetterX(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const pts: Array<[number, number]> = [[0, 0], [0, 4], [1, 1], [1, 3], [2, 2], [3, 1], [3, 3], [4, 0], [4, 4]];
  const ok = pts.every(([r, c]) => isMarked(r, c));
  return { valid: ok, winningPositions: ok ? pts : undefined, pattern: "letter_x" };
}

function checkCross(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const pts: Array<[number, number]> = [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [2, 0], [2, 1], [2, 3], [2, 4]];
  const ok = pts.every(([r, c]) => isMarked(r, c));
  return { valid: ok, winningPositions: ok ? pts : undefined, pattern: "cross" };
}

function checkSmallDiamond(isMarked: (r: number, c: number) => boolean): VerificationResult {
  const pts: Array<[number, number]> = [[1, 2], [2, 1], [2, 3], [3, 2]];
  const ok = pts.every(([r, c]) => isMarked(r, c));
  return { valid: ok, winningPositions: ok ? pts : undefined, pattern: "small_diamond" };
}
