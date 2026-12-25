const INTERMEDIATES = {
  '0,2': 1,
  '2,0': 1,
  '0,6': 3,
  '6,0': 3,
  '2,8': 5,
  '8,2': 5,
  '6,8': 7,
  '8,6': 7,
  '0,8': 4,
  '8,0': 4,
  '2,6': 4,
  '6,2': 4,
  '3,5': 4,
  '5,3': 4,
  '1,7': 4,
  '7,1': 4
};

export function normalizePattern(pattern) {
  if (!pattern || !Array.isArray(pattern) || pattern.length === 0) return [];
  const normalized = [pattern[0]];
  const visited = new Set([pattern[0]]);

  for (let i = 1; i < pattern.length; i++) {
    const current = pattern[i];
    const prev = normalized[normalized.length - 1];
    
    const intermediate = INTERMEDIATES[`${prev},${current}`];
    
    if (intermediate !== undefined && !visited.has(intermediate)) {
      normalized.push(intermediate);
      visited.add(intermediate);
    }
    
    if (!visited.has(current)) {
      normalized.push(current);
      visited.add(current);
    }
  }
  
  return normalized;
}

export function generatePattern() {
  const getRand = (max) => {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0] % max;
  };

  // Structured pattern only: every step goes to a neighbouring dot
  // (horizontal, vertical or diagonal). No knight jumps like 9 -> 4,
  // whose line crosses over other dots and is hard to draw back.
  const neighbours = (node) => {
    const row = Math.floor(node / 3);
    const col = node % 3;
    const result = [];
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (r < 0 || r > 2 || c < 0 || c > 2) continue;
        if (r === row && c === col) continue;
        result.push(r * 3 + c);
      }
    }
    return result;
  };

  const targetLength = 4 + getRand(4); // 4, 5, 6, 7

  // Random walk with backtracking so we never get stuck in a dead end
  // before reaching the target length.
  const search = (pattern, visited) => {
    if (pattern.length >= targetLength) return pattern;
    const options = neighbours(pattern[pattern.length - 1])
      .filter((n) => !visited.has(n));
    // Shuffle options for randomness
    for (let i = options.length - 1; i > 0; i--) {
      const j = getRand(i + 1);
      [options[i], options[j]] = [options[j], options[i]];
    }
    for (const next of options) {
      visited.add(next);
      pattern.push(next);
      const found = search(pattern, visited);
      if (found) return found;
      pattern.pop();
      visited.delete(next);
    }
    return null;
  };

  const start = getRand(9);
  return search([start], new Set([start])) || [0, 1, 2, 5];
}

export function serializePattern(pattern) {
  if (!pattern || !Array.isArray(pattern)) return '';
  // Always normalize to ensure one canonical representation
  const normalized = normalizePattern(pattern);
  return normalized.join('-');
}

export function stringToPattern(str) {
  if (!str || typeof str !== 'string') return [];
  return str.split('-').map(Number);
}

export async function hashPattern(pattern) {
  const canonical = serializePattern(pattern);
  const encoder = new TextEncoder();
  const data = encoder.encode(canonical);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function validatePattern(pattern) {
  if (!Array.isArray(pattern)) return false;
  if (pattern.length < 4 || pattern.length > 9) return false;
  
  const uniqueNodes = new Set(pattern);
  if (uniqueNodes.size !== pattern.length) return false;
  
  for (const node of pattern) {
    if (typeof node !== 'number' || node < 0 || node > 8 || !Number.isInteger(node)) {
      return false;
    }
  }
  
  return true;
}
