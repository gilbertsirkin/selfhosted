import { config } from "dotenv";
import dns from "node:dns";

// override: true ensures values in .env win over any stale exports lingering
// in the shell session (e.g. from an old `export GEMINI_API_KEY=...`), so
// tests always see the same credentials the running app uses.
config({ override: true });

// Prefer IPv4 first for outbound fetches — some environments (e.g. Termux/Android)
// have flaky IPv6 routing that causes undici connect timeouts even though the
// address is reachable via curl. This mirrors the fix already applied via
// NODE_OPTIONS=--dns-result-order=ipv4first, but makes it automatic for anyone
// running `pnpm test` without remembering the flag.
dns.setDefaultResultOrder("ipv4first");
