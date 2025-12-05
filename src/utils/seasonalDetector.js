const { parseISO, getMonth, getDate } = require('date-fns');

// Returns season string based on date (e.g., 'fall', 'winter', etc.)
function getSeason(date) {
	const d = typeof date === 'string' ? parseISO(date) : date;
	const month = getMonth(d) + 1;
	const day = getDate(d);
	// Special: post-Thanksgiving reset for 2025
	if (d.getFullYear() === 2025 && month === 11 && day >= 28) return 'winter';
	if ([12, 1, 2].includes(month)) return 'winter';
	if ([3, 4, 5].includes(month)) return 'spring';
	if ([6, 7, 8].includes(month)) return 'summer';
	if ([9, 10, 11].includes(month)) return 'fall';
	return 'unknown';
}

module.exports = { getSeason };
