// src/main/cards.ts
export interface BingoCard {
  cardIndex: number;
  numbers: number[][];
}

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function generateSingleCard(cardIndex: number): BingoCard {
  const card: number[][] = Array(5).fill(null).map(() => Array(5).fill(0));
  
  // Generate number pools
  const bNumbers = Array.from({ length: 15 }, (_, i) => i + 1);
  const iNumbers = Array.from({ length: 15 }, (_, i) => i + 16);
  const nNumbers = Array.from({ length: 15 }, (_, i) => i + 31);
  const gNumbers = Array.from({ length: 15 }, (_, i) => i + 46);
  const oNumbers = Array.from({ length: 15 }, (_, i) => i + 61);
  
  // Shuffle each column's numbers
  const shuffledB = shuffle(bNumbers);
  const shuffledI = shuffle(iNumbers);
  const shuffledN = shuffle(nNumbers);
  const shuffledG = shuffle(gNumbers);
  const shuffledO = shuffle(oNumbers);
  
  // Fill the card
  for (let row = 0; row < 5; row++) {
    card[row][0] = shuffledB[row]; // B column
    card[row][1] = shuffledI[row]; // I column
    card[row][2] = row === 2 ? 0 : shuffledN[row < 2 ? row : row - 1]; // N column (free space in center)
    card[row][3] = shuffledG[row]; // G column
    card[row][4] = shuffledO[row]; // O column
  }
  
  return { cardIndex, numbers: card };
}

export function generateCards(): BingoCard[] {
  const cards: BingoCard[] = [];
  const usedCardHashes = new Set<string>();
  
  let attempts = 0;
  const maxAttempts = 10000;
  
  while (cards.length < 150 && attempts < maxAttempts) {
    attempts++;
    const card = generateSingleCard(cards.length + 1);
    
    // Create a hash of the card to ensure uniqueness
    const cardHash = JSON.stringify(card.numbers);
    
    if (!usedCardHashes.has(cardHash)) {
      usedCardHashes.add(cardHash);
      cards.push(card);
    }
  }
  
  if (cards.length < 150) {
    console.warn(`Only generated ${cards.length} unique cards out of 150 requested`);
  }
  
  return cards;
}

export function saveCardsToDatabase(db: any, cards: BingoCard[]): void {
  const insert = db.prepare(
    "INSERT INTO cards (card_index, numbers) VALUES (?, ?)"
  );
  
  const insertMany = db.transaction((cards: BingoCard[]) => {
    for (const card of cards) {
      insert.run(card.cardIndex, JSON.stringify(card.numbers));
    }
  });
  
  insertMany(cards);
}
