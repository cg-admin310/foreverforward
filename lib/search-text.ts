/** Someone's search words, safe to drop into a database filter: no commas, quotes, brackets or wildcards that could change what it looks for. */
export const searchText = (s: string) => s.replace(/[,()"'\\%*]/g, " ").trim().slice(0, 100);
