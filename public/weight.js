export function summarize(items, bagGrams, limitGrams) {
  const totals = { pieces: 0, packedPieces: 0, plannedGrams: bagGrams, packedGrams: bagGrams };
  for (const item of items) {
    const weight = item.quantity * item.grams;
    totals.pieces += item.quantity;
    totals.plannedGrams += weight;
    if (item.packed) {
      totals.packedPieces += item.quantity;
      totals.packedGrams += weight;
    }
  }
  return { ...totals, headroom: limitGrams - totals.plannedGrams };
}
