import { describe, expect, it } from "vitest";
import { getConfig } from "../src/config";

describe("config mode smoke", () => {
  it.each([
    "./nostr-mind.config.json.example",
    "./nostr-claw.config.json.example",
  ])("loads the network-disabled starter config %s", (configPath) => {
    const config = getConfig(configPath);

    expect(config.nostrRelays).toEqual([]);
    expect(config.watchlists.length).toBeGreaterThan(0);
    expect(config.watchlists.every((watchlist) => !watchlist.active)).toBe(true);
    expect(config.aiProvider).toBe("ollama");
    expect(config.aiFallbackProviders).toEqual([]);
    expect(config.openAiApiKey).toBeUndefined();
    expect(config.openRouterApiKey).toBeUndefined();
    expect(config.geminiApiKey).toBeUndefined();
    expect(config.notifyRecipientNpub).toBeUndefined();
    expect(config.notifierSenderNsec).toBeUndefined();
    expect(config.aiRpm).toBeGreaterThan(0);
  });
});
