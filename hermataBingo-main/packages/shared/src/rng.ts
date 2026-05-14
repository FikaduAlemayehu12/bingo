export function createBallShuffler(seedHex: string) {
  // Simple seeded random using seed
  let seedValue = 0;
  for (let i = 0; i < seedHex.length; i += 2) {
    const byte = parseInt(seedHex.substring(i, i + 2), 16);
    seedValue = ((seedValue << 8) | byte) >>> 0;
  }
  
  function seededRandom() {
    seedValue = (seedValue * 1664525 + 1013904223) >>> 0;
    return seedValue / 0x100000000;
  }
  
  return {
    allShuffledOrder(): number[] {
      const numbers = Array.from({ length: 75 }, (_, i) => i + 1);
      
      // Fisher-Yates shuffle with seeded random
      for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(seededRandom() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
      }
      
      return numbers;
    }
  };
}
