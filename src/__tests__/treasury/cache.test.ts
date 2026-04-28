import { describe, it, expect, beforeEach } from "vitest";
import { TreasuryCache } from "@/lib/providers/treasury/cache";

describe("TreasuryCache", () => {
  let cache: TreasuryCache;

  beforeEach(() => {
    cache = new TreasuryCache();
  });

  it("stores and retrieves values", () => {
    cache.set("test-key", { value: 42 }, "2025-04-10", 60000);
    const result = cache.get<{ value: number }>("test-key");
    expect(result).not.toBeNull();
    expect(result!.data.value).toBe(42);
    expect(result!.dataDate).toBe("2025-04-10");
  });

  it("returns null for missing keys", () => {
    expect(cache.get("nonexistent")).toBeNull();
  });

  it("evicts expired entries on access", () => {
    // Set with 1ms TTL
    cache.set("expired", "data", "2025-04-10", 1);
    // Wait a bit for expiration
    const start = Date.now();
    while (Date.now() - start < 5) {} // Busy wait 5ms
    expect(cache.get("expired")).toBeNull();
  });

  it("has() returns true for valid entries", () => {
    cache.set("key", "value", "2025-04-10", 60000);
    expect(cache.has("key")).toBe(true);
  });

  it("has() returns false for missing entries", () => {
    expect(cache.has("missing")).toBe(false);
  });

  it("delete() removes entries", () => {
    cache.set("key", "value", "2025-04-10", 60000);
    cache.delete("key");
    expect(cache.get("key")).toBeNull();
  });

  it("clear() removes all entries", () => {
    cache.set("a", 1, "2025-04-10", 60000);
    cache.set("b", 2, "2025-04-10", 60000);
    cache.clear();
    expect(cache.get("a")).toBeNull();
    expect(cache.get("b")).toBeNull();
  });

  it("stats() reports entry count and keys", () => {
    cache.set("a", 1, "2025-04-10", 60000);
    cache.set("b", 2, "2025-04-10", 60000);
    const stats = cache.stats();
    expect(stats.entries).toBe(2);
    expect(stats.keys).toContain("a");
    expect(stats.keys).toContain("b");
  });

  it("evictExpired() cleans up stale entries", () => {
    cache.set("fresh", "data", "2025-04-10", 60000);
    cache.set("stale", "data", "2025-04-10", 1);
    const start = Date.now();
    while (Date.now() - start < 5) {} // Busy wait 5ms
    const evicted = cache.evictExpired();
    expect(evicted).toBe(1);
    expect(cache.has("fresh")).toBe(true);
    expect(cache.has("stale")).toBe(false);
  });

  it("exportSnapshot() and importSnapshot() round-trip", () => {
    cache.set("key", { x: 1 }, "2025-04-10", 60000);
    const snapshot = cache.exportSnapshot();

    const cache2 = new TreasuryCache();
    const imported = cache2.importSnapshot(snapshot);
    expect(imported).toBe(1);

    const result = cache2.get<{ x: number }>("key");
    expect(result).not.toBeNull();
    expect(result!.data.x).toBe(1);
  });

  it("importSnapshot() skips expired entries", () => {
    cache.set("expired", "data", "2025-04-10", 1);
    const start = Date.now();
    while (Date.now() - start < 5) {} // Busy wait 5ms
    const snapshot = cache.exportSnapshot();

    const cache2 = new TreasuryCache();
    const imported = cache2.importSnapshot(snapshot);
    expect(imported).toBe(0);
  });
});
