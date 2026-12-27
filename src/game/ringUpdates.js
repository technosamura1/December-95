// Batch the contiguous writes made by particle emitters and wheel tracks.
// Three.js expects component offsets, not vertices. One slot may span several vertices.
export function createRingUpdates(capacity, ...attributes) {
  const streams = attributes.map(attribute => {
    const stride = attribute.array.length / capacity;
    if (!Number.isInteger(stride) || stride < 1) throw Error('Invalid ring buffer stride');
    return {attribute, stride};
  });
  let pending = 0;
  return {
    written(count=1) {
      pending = Math.min(capacity, pending + count);
    },
    flush(next) {
      if (!pending) return;
      const start = (next + capacity - pending) % capacity;
      const first = Math.min(capacity - start, pending);
      for (const {attribute, stride} of streams) {
        if (pending === capacity) {
          this.refresh(attribute);
          continue;
        }
        attribute.addUpdateRange(start * stride, first * stride);
        if (pending > first) attribute.addUpdateRange(0, (pending-first) * stride);
        attribute.needsUpdate = true;
      }
      pending = 0;
    },
    // Rebasing or clearing affects one entire attribute. Include this range even
    // when a partial write follows before the next render.
    refresh(attribute) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, attribute.array.length);
      attribute.needsUpdate = true;
    }
  };
}
