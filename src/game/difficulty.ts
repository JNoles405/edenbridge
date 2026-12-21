// Difficulty, chosen when a town is founded: how much it starts with, and how
// often fires and bandits trouble it (bandits also come stronger).

export type Difficulty = "easy" | "normal" | "hard";
export const DIFFICULTY: Record<Difficulty, { icon: string; name: string; blurb: string; start: number; fire: number; raids: number }> = {
  easy: { icon: "🌱", name: "Gentle", blurb: "Twice the starting goods; fires and bandits half as often.", start: 2, fire: 0.5, raids: 0.5 },
  normal: { icon: "⚖️", name: "Steady", blurb: "The game as designed.", start: 1, fire: 1, raids: 1 },
  hard: { icon: "🔥", name: "Harsh", blurb: "Less to start with; more fires, and bandits come more often and stronger.", start: 0.6, fire: 1.5, raids: 1.3 },
};
