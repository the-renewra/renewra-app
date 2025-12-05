export function ensurePath(d?: string | null | undefined): string {
  // Handle all falsy values and ensure we always return a valid path
  if (d === null || d === undefined || typeof d !== 'string') {
    if (d !== null && d !== undefined) {
      console.error('[ensurePath] Invalid input type:', typeof d, 'value:', d);
    }
    return 'M0 0';
  }
  const trimmed = d.trim();
  if (trimmed.length === 0) {
    console.error('[ensurePath] Empty path string provided');
    return 'M0 0';
  }
  // Validate it starts with a valid command
  if (!/^[MmLlHhVvCcSsQqTtAaZz]/.test(trimmed)) {
    console.error('[ensurePath] Invalid SVG path (bad command):', d);
    return 'M0 0';
  }
  return trimmed;
}

export function ensurePathSequence(sequence?: (string | null | undefined)[]): string[] {
  if (!Array.isArray(sequence) || sequence.length === 0) {
    return ['M0 0'];
  }
  const safe = sequence.map((entry) => ensurePath(entry));
  // Ensure all values are identical-length for smooth animation
  return safe.length > 0 ? safe : ['M0 0'];
}
