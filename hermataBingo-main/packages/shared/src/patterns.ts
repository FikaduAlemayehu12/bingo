//src/shared/patterns.ts
export interface Pattern {
  id: string;
  name: string;
  description: string;
}

export const patterns: Pattern[] = [
  { id: 'any_line', name: 'Any Line', description: 'Horizontal, Vertical, or Diagonal' },
  { id: 'four_corners', name: 'Four Corners', description: 'Four corners of the card' },
  { id: 'blackout', name: 'Blackout', description: 'Fill entire card' },
  { id: 'cross', name: 'Cross', description: 'Full cross shape through center' },
  { id: 'large_diamond', name: 'Large Diamond', description: 'Large diamond shape' },
  { id: 'outside_edge', name: 'Outside Edge', description: 'Outer frame' },
  { id: 'letter_t', name: 'Letter T', description: 'T shape' },
  { id: 'letter_l', name: 'Letter L', description: 'L shape' },
  { id: 'letter_x', name: 'Letter X', description: 'X shape' },
];