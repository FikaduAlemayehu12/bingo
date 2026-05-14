// src/main/devWinnerLogger.ts
//
// ⚠️  DEV-ONLY — tells you WHICH CARDS ARE CURRENTLY WINNING
//     after each number is called, so you know which to verify.
//
// Overwrites winner_log.txt after every number call.
// Location:  logs/winner_log.txt
//

import fs from 'fs';
import path from 'path';
import { verifyCardWin, BingoPattern } from '../security/verify.js';

function getLogPath(): string {
  return path.join(process.cwd(), 'logs', 'winner_log.txt');
}

function isDevMode(): boolean {
  return process.env.NODE_ENV !== 'production';
}

function ensureDirExists(filePath: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// ─────────────────────────────────────────────────────────────────────────────

export interface WinnersSnapshot {
  gameId: number;
  pattern: string;
  calledNumbers: Array<{ number: number; letter: string }>;
  /** Map of cardIndex → 2-D grid (card.numbers from gameData.cards) */
  cards: Map<number, number[][]>;
  /** The selected card indices for this game */
  selectedCardIndices: number[];
}

/**
 * Called after every number. Scans all selected cards, writes who wins NOW.
 * Silently no-ops in production.
 */
export function logCurrentWinners(snapshot: WinnersSnapshot): void {
  try {
    if (!isDevMode()) return;

    const logPath = getLogPath();
    ensureDirExists(logPath);

    const { gameId, pattern, calledNumbers, cards, selectedCardIndices } = snapshot;
    const ts = new Date().toISOString();
    const patterns = pattern.split(',').map(p => p.trim()) as BingoPattern[];

    // ── Scan every selected card ──────────────────────────────────────────────
    const winners: Array<{ cardIndex: number; matchedPattern: string; winningNumbers: string }> = [];

    for (const cardIndex of selectedCardIndices) {
      const grid = cards.get(cardIndex);
      if (!grid) continue;

      for (const pat of patterns) {
        const result = verifyCardWin(grid, calledNumbers, pat);
        if (result.valid) {
          const nums = (result.winningPositions ?? [])
            .map(([r, c]: [number, number]) => grid[r][c] === 0 ? '★' : String(grid[r][c]))
            .join(', ');
          winners.push({ cardIndex, matchedPattern: pat, winningNumbers: nums });
          break; // first matching pattern is enough
        }
      }
    }
    // ─────────────────────────────────────────────────────────────────────────

    const sep  = '═'.repeat(48);
    const dash = '─'.repeat(48);

    // Called numbers grouped by letter
    const byLetter: Record<string, number[]> = { B: [], I: [], N: [], G: [], O: [] };
    for (const cn of calledNumbers) {
      if (byLetter[cn.letter]) byLetter[cn.letter].push(cn.number);
    }
    const calledStr = Object.entries(byLetter)
      .map(([l, nums]) => `  ${l}: ${nums.length ? nums.join(', ') : '—'}`)
      .join('\n');

    // Winner list
    let winnerBlock: string;
    if (winners.length === 0) {
      winnerBlock = '  (none yet)';
    } else {
      winnerBlock = winners
        .map(w => `  ✅ Card #${String(w.cardIndex).padEnd(4)} → [${w.matchedPattern}]  winning: ${w.winningNumbers}`)
        .join('\n');
    }

    const content = [
      sep,
      `  WINNER LOG — Game #${gameId}`,
      `  Updated : ${ts}`,
      `  Pattern : ${pattern}`,
      `  Called  : ${calledNumbers.length} / 75`,
      sep,
      '',
      'Called numbers:',
      calledStr,
      '',
      dash,
      `Cards currently winning (${winners.length} / ${selectedCardIndices.length} selected):`,
      dash,
      winnerBlock,
      '',
      dash,
      `All selected cards (${selectedCardIndices.length}):`,
      `  ${selectedCardIndices.join(', ')}`,
      '',
      '(DEV only — not written in production builds)',
      sep,
    ].join('\n');

    fs.writeFileSync(logPath, content, 'utf8');

  } catch {
    // Never crash the main process
  }
}

/** Clears the log file on app start. Silent no-op in production. */
export function initWinnerLog(): void {
  try {
    if (!isDevMode()) return;

    const logPath = getLogPath();
    ensureDirExists(logPath);

    fs.writeFileSync(
      logPath,
      `WINNER LOG — started ${new Date().toISOString()}\nWaiting for first number to be called...\n`,
      'utf8'
    );

    console.log(`[DEV] Winner log → ${logPath}`);
  } catch {
    // Never crash the main process
  }
}
