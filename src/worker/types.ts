export interface Env {
  // Cloudflare D1 Database binding
  DB: D1Database;
  // Static Assets Fetcher binding
  ASSETS?: Fetcher;
}
