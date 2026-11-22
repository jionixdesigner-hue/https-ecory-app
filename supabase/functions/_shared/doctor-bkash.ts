export function bkashConfig() {
  const key = Deno.env.get("BKASH_APP_KEY");
  const secret = Deno.env.get("BKASH_APP_SECRET");
  const username = Deno.env.get("BKASH_USERNAME");
  const password = Deno.env.get("BKASH_PASSWORD");
  if (!key || !secret || !username || !password) return null;
  const live = Deno.env.get("BKASH_LIVE") === "true";
  const host = live ? "tokenized.pay.bka.sh" : "tokenized.sandbox.bka.sh";
  return {
    key,
    secret,
    username,
    password,
    live,
    base: `https://${host}/v1.2.0-beta/tokenized`,
  };
}
type Config = NonNullable<ReturnType<typeof bkashConfig>>;
let token: { base: string; value: string; expires: number } | undefined;
let inflight: Promise<string> | undefined;

async function grant(config: Config) {
  const response = await fetch(config.base + "/checkout/token/grant", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      username: config.username,
      password: config.password,
    },
    body: JSON.stringify({ app_key: config.key, app_secret: config.secret }),
    signal: AbortSignal.timeout(30000),
  });
  const result = await response.json();
  if (!response.ok || typeof result.id_token !== "string" || !result.id_token)
    throw new Error("bKash could not authenticate");
  token = {
    base: config.base,
    value: result.id_token,
    expires:
      Date.now() + Math.max(0, Number(result.expires_in ?? 0) - 60) * 1000,
  };
  return token.value;
}

export async function bkashRequest(
  config: Config,
  action: "create" | "execute" | "payment/status",
  body: object,
) {
  let authorization =
    token?.base === config.base && token.expires > Date.now()
      ? token.value
      : undefined;
  if (!authorization) {
    inflight ??= grant(config).finally(() => {
      inflight = undefined;
    });
    authorization = await inflight;
  }
  const response = await fetch(config.base + "/checkout/" + action, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: authorization,
      "X-App-Key": config.key,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  if (response.status === 401) token = undefined;
  if (!response.ok) throw new Error("bKash request failed");
  return await response.json();
}
