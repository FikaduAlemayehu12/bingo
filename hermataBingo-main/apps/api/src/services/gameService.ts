import { query } from '../lib/db.js';
import { randomUUID } from 'crypto';
import { verifyCardWin, BingoPattern, CalledNumber } from '../../../../packages/shared/src/verify.js';
import { CARTELA_DATA, convertToGrid } from '../../../../packages/shared/src/cartelaData.js';

export interface CreateGameInput {
  name: string;
  description?: string;
  config?: Record<string, unknown>;
  payoutPolicy?: Record<string, unknown>;
}

export interface Game {
  id: string;
  name: string;
  description: string | null;
  status: string;
  config: Record<string, unknown>;
  payout_policy: Record<string, unknown> | null;
  created_by: string;
  started_at: Date | null;
  closed_at: Date | null;
  created_at: Date;
}

// SQLite stores JSON as text — parse it back to objects
function parseGameRow(row: any): Game {
  return {
    ...row,
    config: typeof row.config === 'string' ? JSON.parse(row.config) : (row.config || {}),
    payout_policy: typeof row.payout_policy === 'string' ? JSON.parse(row.payout_policy) : row.payout_policy,
  };
}

export async function findGameById(id: string) {
  const result = await query(
    `SELECT g.*, u.username as created_by_username
     FROM games g
     LEFT JOIN users u ON g.created_by = u.id
     WHERE g.id = ?`,
    [id]
  );
  const row = result.rows[0];
  return row ? parseGameRow(row) : undefined;
}

export async function findGamesByUser(userId: string, isSuperAdmin: boolean) {
  if (isSuperAdmin) {
    const result = await query(
      `SELECT g.*, u.username as created_by_username
       FROM games g
       LEFT JOIN users u ON g.created_by = u.id
       ORDER BY g.created_at DESC`
    );
    return result.rows.map(parseGameRow);
  }

  const result = await query(
    `SELECT g.*, u.username as created_by_username
     FROM games g
     LEFT JOIN users u ON g.created_by = u.id
     WHERE g.created_by = ?
     ORDER BY g.created_at DESC`,
    [userId]
  );
  return result.rows.map(parseGameRow);
}

export async function getLastGameConfig(userId: string) {
  const result = await query(
    `SELECT config FROM games WHERE created_by = ? ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
  if (result.rows.length === 0) return null;
  const row = result.rows[0];
  return typeof row.config === 'string' ? JSON.parse(row.config) : (row.config || {});
}

export async function createGame(input: CreateGameInput, userId: string) {
  const id = randomUUID();
  const result = await query(
    `INSERT INTO games (id, name, description, config, payout_policy, created_by)
     VALUES (?, ?, ?, ?, ?, ?)
     RETURNING *`,
    [
      id,
      input.name,
      input.description || null,
      JSON.stringify(input.config || {}),
      JSON.stringify(input.payoutPolicy || {}),
      userId,
    ]
  );
  const row = result.rows[0];
  if (!row) throw new Error('Failed to create game');

  // Populate game_players for the selected cards
  const config = input.config as any;
  if (config && config.selectedCards && Array.from(config.selectedCards).length > 0) {
    const selectedCards = config.selectedCards as number[];
    for (const cardIndex of selectedCards) {
      const flatData = CARTELA_DATA[cardIndex];
      if (flatData) {
        const cardGrid = convertToGrid(flatData);
        await query(
          `INSERT INTO game_players (id, game_id, user_id, card_numbers)
           VALUES (?, ?, ?, ?)`,
          [`${id}_${cardIndex}`, id, userId, JSON.stringify(cardGrid)]
        );
      }
    }
  }

  return parseGameRow(row);
}

export async function updateGame(id: string, data: Partial<CreateGameInput>) {
  const updates: string[] = [];
  const values: unknown[] = [];

  if (data.name) {
    updates.push(`name = ?`);
    values.push(data.name);
  }
  if (data.description !== undefined) {
    updates.push(`description = ?`);
    values.push(data.description);
  }
  if (data.config) {
    updates.push(`config = ?`);
    values.push(JSON.stringify(data.config));
  }
  if (data.payoutPolicy) {
    updates.push(`payout_policy = ?`);
    values.push(JSON.stringify(data.payoutPolicy));
  }

  if (updates.length === 0) throw new Error('No fields to update');

  updates.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(id);

  const result = await query(
    `UPDATE games SET ${updates.join(', ')} WHERE id = ? RETURNING *`,
    values
  );
  const row = result.rows[0];
  return row ? parseGameRow(row) : undefined;
}

export async function startGame(id: string) {
  const result = await query(
    `UPDATE games SET status = 'active', started_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND status = 'pending'
     RETURNING *`,
    [id]
  );
  
  const row = result.rows[0];
  if (row) {
    // Automatically create the first round for new games
    await createRound(id);
    return parseGameRow(row);
  }
  
  return undefined;
}


export async function pauseGame(id: string) {
  const result = await query(
    `UPDATE games SET status = 'paused', updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND status = 'active'
     RETURNING *`,
    [id]
  );
  const row = result.rows[0];
  return row ? parseGameRow(row) : undefined;
}

export async function closeGame(id: string) {
  const result = await query(
    `UPDATE games SET status = 'closed', closed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND status IN ('active', 'paused')
     RETURNING *`,
    [id]
  );
  const row = result.rows[0];
  return row ? parseGameRow(row) : undefined;
}

export async function deleteGame(id: string) {
  await query(`DELETE FROM games WHERE id = ?`, [id]);
}

export async function createRound(gameId: string) {
  const lastRound = await query(
    `SELECT MAX(round_number) as max_round FROM game_rounds WHERE game_id = ?`,
    [gameId]
  );

  const nextRound = (lastRound.rows[0]?.max_round || 0) + 1;
  const id = randomUUID();

  const result = await query(
    `INSERT INTO game_rounds (id, game_id, round_number, status)
     VALUES (?, ?, ?, 'pending')
     RETURNING *`,
    [id, gameId, nextRound]
  );
  return result.rows[0];
}

export async function getRounds(gameId: string) {
  const result = await query(
    `SELECT * FROM game_rounds WHERE game_id = ? ORDER BY round_number`,
    [gameId]
  );
  return result.rows;
}

export async function getLatestRound(gameId: string) {
  const result = await query(
    'SELECT * FROM game_rounds WHERE game_id = ? ORDER BY round_number DESC LIMIT 1',
    [gameId]
  );
  return result.rows[0];
}

export async function drawNumber(gameId: string) {
  let round = await getLatestRound(gameId);
  
  if (!round) {
    // If no round exists, check if game is active and create one
    const game = await findGameById(gameId);
    if (game && game.status === 'active') {
      round = await createRound(gameId);
    } else {
      return null;
    }
  }


  const calledResult = await query(
    'SELECT number FROM draw_events WHERE round_id = ?',
    [round.id]
  );
  const calledNumbers = calledResult.rows.map((r: { number: number }) => r.number);

  if (calledNumbers.length >= 75) {
    return null;
  }

  let num: number;
  do {
    num = Math.floor(Math.random() * 75) + 1;
  } while (calledNumbers.includes(num));

  const id = randomUUID();
  const result = await query(
    'INSERT INTO draw_events (id, round_id, number) VALUES (?, ?, ?) RETURNING *',
    [id, round.id, num]
  );

  return {
    number: num,
    letter: num <= 15 ? 'B' : num <= 30 ? 'I' : num <= 45 ? 'N' : num <= 60 ? 'G' : 'O',
    roundId: round.id,
    calledAt: result.rows[0].called_at,
  };
}

export async function claimWin(gameId: string, userId: string, cardIndex: number, pattern: string) {
  // 1. Get game and current round
  const game = await findGameById(gameId);
  if (!game || game.status !== 'active') throw new Error('Invalid game state');

  const round = await getLatestRound(gameId);
  if (!round) throw new Error('No active round');

  // 2. Fetch the user's card numbers for the given card index
  // Note: id is now "${gameId}_${cardIndex}"
  const player = await query(
    `SELECT card_numbers FROM game_players WHERE game_id = ? AND user_id = ? AND id = ?`,
    [gameId, userId, `${gameId}_${cardIndex}`]
  );
  const playerRow = player.rows[0];
  if (!playerRow) throw new Error('User does not have a valid card for this game');

  const cardNumbers = JSON.parse(playerRow.card_numbers);

  // 3. Fetch called numbers for the current round
  const calledNumbersResult = await query(
    `SELECT number, called_at FROM draw_events WHERE round_id = ?`,
    [round.id]
  );
  const calledNumbers: CalledNumber[] = calledNumbersResult.rows.map(r => ({
    number: r.number,
    letter: r.number <= 15 ? 'B' : r.number <= 30 ? 'I' : r.number <= 45 ? 'N' : r.number <= 60 ? 'G' : 'O',
    called_at: r.called_at
  }));

  // 4. Verify the win server-side
  const verification = verifyCardWin(cardNumbers, calledNumbers, pattern as BingoPattern);
  if (!verification.valid) {
    throw new Error(`Win claim rejected: ${verification.reason || 'Invalid pattern'}`);
  }

  // 5. record the win in game_rounds (append to winning_numbers)
  const currentWinners = JSON.parse(round.winning_numbers || '[]');
  if (!currentWinners.includes(cardIndex)) {
    try {
      await query('BEGIN');
      
      currentWinners.push(cardIndex);
      await query(
        `UPDATE game_rounds SET winning_numbers = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [JSON.stringify(currentWinners), round.id]
      );
      
      // Also mark as winner in game_players
      await query(
        `UPDATE game_players SET is_winner = 1 WHERE id = ?`,
        [`${gameId}_${cardIndex}`]
      );

      // 6. Handle Credit Reduction (Host Balance)
      const config = game.config as any;
      const cardCost = config.cardCost || 20;
      const cardsCount = config.selectedCards?.length || 0;
      const hostPercentage = config.hostPercentage || 33;
      
      const houseFee = parseFloat((cardCost * cardsCount * (hostPercentage / 100)).toFixed(2));
      
      // Check Exception: 3 or more winners AND uncalled numbers
      const allWinnersResult = await query(
        `SELECT COUNT(*) as winner_count FROM game_players WHERE game_id = ? AND is_winner = 1`,
        [gameId]
      );
      const totalWinners = parseInt(allWinnersResult.rows[0].winner_count, 10);
      
      // Check if uncalled numbers exist (not all 75 called)
      const allCalledResult = await query(
          `SELECT COUNT(DISTINCT number) as called_count 
           FROM draw_events de
           JOIN game_rounds gr ON de.round_id = gr.id
           WHERE gr.game_id = ?`,
          [gameId]
      );
      const totalCalled = parseInt(allCalledResult.rows[0].called_count, 10);
      
      const isException = totalWinners >= 3 && totalCalled < 75;
      
      if (!isException) {
        // Get current balance
        const userResult = await query(`SELECT balance FROM users WHERE id = ?`, [game.created_by]);
        const currentBalance = parseFloat(userResult.rows[0].balance || '0');
        
        // Deduct fee: balance = balance - houseFee
        await query(
          `UPDATE users SET balance = balance - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [houseFee, game.created_by]
        );
        
        // Audit Log for fee deduction
        await query(
          `INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [randomUUID(), game.created_by, 'game.fee_deduction', 'game', gameId, JSON.stringify({ 
            oldBalance: currentBalance, 
            newBalance: currentBalance - houseFee, 
            reduction: houseFee,
            winnersCount: totalWinners,
            totalCalled
          })]
        );
      }
      
      await query('COMMIT');
    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  }

  return { success: true, cardIndex, pattern };
}

export async function getGameStatsDetailed(fromDate: string, toDate: string, userId?: string) {
  let sql = `
    SELECT g.*, u.username as created_by_username
    FROM games g
    LEFT JOIN users u ON g.created_by = u.id
    WHERE date(datetime(g.created_at, '+3 hours')) >= ? 
      AND date(datetime(g.created_at, '+3 hours')) <= ?
  `;
  const params: unknown[] = [fromDate, toDate];

  if (userId) {
    sql += ` AND g.created_by = ?`;
    params.push(userId);
  }

  sql += ` ORDER BY g.created_at DESC`;

  const result = await query(sql, params);

  return result.rows.map(row => {
    const game = parseGameRow(row);
    const cardCount = (game.config as any).selectedCards?.length || 0;
    const cardCost = (game.config as any).cardCost || 0;
    const hostPercentage = (game.config as any).hostPercentage || 0;

    const totalCollected = cardCount * cardCost;
    const houseAmount = totalCollected * (hostPercentage / 100);
    const winnerAmount = totalCollected - houseAmount;

    return {
      id: game.id,
      cardCount,
      cardPrice: cardCost,
      collected: totalCollected,
      winnerAmount,
      houseAmount,
      currentPackage: 0,
      time: game.created_at,
      date: game.created_at,
      username: (game as any).created_by_username,
      status: game.status
    };
  });
}
