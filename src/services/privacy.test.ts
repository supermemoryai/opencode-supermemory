import { describe, expect, test } from "bun:test";

import { redactCapturedContent, redactSecrets } from "./privacy.js";

describe("secret redaction", () => {
  test("redacts PEM keys, URL credentials, assignments, bearer tokens, provider tokens, and JWTs", () => {
    const pem =
      "-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA9f8e7d6c5b4a3210TESTBODY001\n-----END RSA PRIVATE KEY-----";
    expect(redactSecrets(pem)).toBe("[REDACTED:private_key]");

    expect(
      redactSecrets("DATABASE_URL=postgres://pg_user:SuperSecretPass99@db.internal:5432/app"),
    ).toBe("DATABASE_URL=postgres://[REDACTED:url_credentials]@db.internal:5432/app");

    expect(redactSecrets('STRIPE_CLIENT_SECRET="whsec_c1d2e3f4a5b60718293a4b5c6d"')).toBe(
      'STRIPE_CLIENT_SECRET="[REDACTED:credential]"',
    );
    expect(redactSecrets("AUTH_TOKEN=AuthTok_7391826450_Staging")).toBe(
      "AUTH_TOKEN=[REDACTED:credential]",
    );

    expect(
      redactSecrets("Authorization: Bearer v4_live_token_99887766554433221100aabb"),
    ).toBe("Authorization: Bearer [REDACTED:bearer_token]");

    expect(redactSecrets("key sk-proj-9f8e7d6c5b4a3210fedcba9876543210 failed")).toBe(
      "key [REDACTED:provider_token] failed",
    );
    expect(redactSecrets("sm_a1b2c3d4e5f60718293a4b5c6d7e8f90")).toBe(
      "[REDACTED:provider_token]",
    );
    expect(redactSecrets("ghp_4K9mN2pQ7rS5tU8vW1xY3zA6bC0dE2fG4hI6")).toBe(
      "[REDACTED:provider_token]",
    );
    expect(redactSecrets("AKIA9F8E7D6C5B4A3210")).toBe("[REDACTED:provider_token]");

    const jwt =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQ5MjEifQ.9f8e7d6c5b4a3210fedcba9876543210";
    expect(redactSecrets(`cookie ${jwt}`)).toBe("cookie [REDACTED:jwt]");
  });

  test("preserves placeholders and ordinary non-secret strings", () => {
    const benign = [
      "OPENAI_API_KEY=your-api-key-here",
      "API_KEY=<API_KEY>",
      "SECRET_KEY=${MY_SECRET}",
      "DATABASE_URL=postgres://user:password@localhost:5432/dev",
      "Authorization: Bearer <token>",
      'AUTH_TOKEN="changeme"',
      'password = "short"',
      "commit 90b536a41029b3b66ee7a18e3706d155ac8cd0e5",
      "https://api.example.com/v1/users",
    ];
    for (const line of benign) {
      expect(redactSecrets(line)).toBe(line);
    }
  });

  test("redactCapturedContent strips private tags and redacts secrets together", () => {
    const sanitized = redactCapturedContent(
      "deploy with OPENAI_API_KEY=sk-proj-9f8e7d6c5b4a3210fedcba9876543210 and <private>falcon</private>",
    );
    expect(sanitized).toBe("deploy with OPENAI_API_KEY=[REDACTED:credential] and [REDACTED]");
  });
});
