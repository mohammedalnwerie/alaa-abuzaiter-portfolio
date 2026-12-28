const today = new Date();

/** Build date as a decimal year (December 2026 = 2026 + 11/12). Ends every "to present" bar. */
export const NOW = today.getFullYear() + today.getMonth() / 12;
