const MS_IN_DAY = 24 * 60 * 60 * 1000;

const toDayNumber = (value) => {
  if (!value) return null;
  const dayString = value.slice(0, 10);
  const parts = dayString.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return null;
  }
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
};

const uniqueDayNumbers = (entries) => {
  const seen = new Set();
  const result = [];
  entries.forEach((entry) => {
    const source = entry?.completed_at ?? entry;
    const dayNumber = typeof source === 'string' ? toDayNumber(source) : null;
    if (dayNumber === null || seen.has(dayNumber)) {
      return;
    }
    seen.add(dayNumber);
    result.push(dayNumber);
  });
  return result;
};

export const levelFromXp = (xp = 0) => Math.max(1, Math.floor(xp / 500) + 1);

export async function calculateStreaks(supabase, userId) {
  const { data, error } = await supabase
    .from('routine_completions')
    .select('completed_at')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to calculate streaks');
  }

  if (!data || data.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const uniqueDays = uniqueDayNumbers(data);
  if (uniqueDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const today = toDayNumber(new Date().toISOString().slice(0, 10));
  if (today === null) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const daysDesc = uniqueDays.sort((a, b) => b - a);
  const daysAsc = [...daysDesc].reverse();

  let currentStreak = 0;
  let prevDay = today;
  for (const day of daysDesc) {
    if (currentStreak === 0) {
      const diffToday = Math.round((today - day) / MS_IN_DAY);
      if (diffToday > 1) break;
      currentStreak = 1;
      prevDay = day;
      continue;
    }
    const diff = Math.round((prevDay - day) / MS_IN_DAY);
    if (diff === 0) {
      continue;
    }
    if (diff === 1) {
      currentStreak += 1;
      prevDay = day;
      continue;
    }
    break;
  }

  let longestStreak = 0;
  let streak = 0;
  let lastDay = null;
  for (const day of daysAsc) {
    if (lastDay === null) {
      streak = 1;
      longestStreak = 1;
      lastDay = day;
      continue;
    }
    const diff = Math.round((day - lastDay) / MS_IN_DAY);
    if (diff === 0) {
      continue;
    }
    if (diff === 1) {
      streak += 1;
    } else {
      streak = 1;
    }
    if (streak > longestStreak) {
      longestStreak = streak;
    }
    lastDay = day;
  }

  return {
    currentStreak,
    longestStreak,
  };
}
