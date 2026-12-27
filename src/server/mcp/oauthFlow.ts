import {
  parseOAuthMetadata,
  type ParsedOAuthMetadata,
  OAuthMetadataError,
} from "./oauthDiscovery.js";

// Generischer OAuth-Client-Flow (Discovery → Autorisierungs-URL → Token-Tausch).
// Alles datengetrieben aus den Discovery-Metadaten — keine Provider-Ausnahmen.

export interface OAuthFlowOptions {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

function extractResourceMetadataUrl(wwwAuthenticate: string | null): string | null {
  if (!wwwAuthenticate) return null;
  const match = wwwAuthenticate.match(/resource_metadata="([^"]+)"/);
  return match ? match[1] : null;
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function discoverOAuthMetadata(
  mcpEndpoint: string,
  options: OAuthFlowOptions = {}
): Promise<ParsedOAuthMetadata> {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const fetchImpl = options.fetchImpl ?? fetch;

  const initRes = await fetchWithTimeout(
    fetchImpl,
    mcpEndpoint,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "louis-crm", version: "1.0.0" },
        },
      }),
    },
    timeoutMs
  );

  const resourceMetadataUrl = extractResourceMetadataUrl(
    initRes.headers.get("www-authenticate")
  );
  if (!resourceMetadataUrl) {
    throw new OAuthMetadataError(
      "Kein resource_metadata im WWW-Authenticate-Header — Server bietet keine OAuth-Discovery an"
    );
  }

  const prRes = await fetchWithTimeout(
    fetchImpl,
    resourceMetadataUrl,
    { headers: { accept: "application/json" } },
    timeoutMs
  );
  if (!prRes.ok) {
    throw new OAuthMetadataError(`oauth-protected-resource nicht erreichbar (HTTP ${prRes.status})`);
  }
  const protectedResource = (await prRes.json()) as unknown;

  const authServers = (protectedResource as { authorization_servers?: string[] })
    .authorization_servers;
  if (!authServers || authServers.length === 0) {
    throw new OAuthMetadataError("authorization_servers fehlt in oauth-protected-resource");
  }

  const asUrl = `${authServers[0].replace(/\/$/, "")}/.well-known/oauth-authorization-server`;
  const asRes = await fetchWithTimeout(
    fetchImpl,
    asUrl,
    { headers: { accept: "application/json" } },
    timeoutMs
  );
  if (!asRes.ok) {
    throw new OAuthMetadataError(
      `oauth-authorization-server nicht erreichbar (HTTP ${asRes.status})`
    );
  }
  const authorizationServer = (await asRes.json()) as unknown;

  return parseOAuthMetadata(protectedResource, authorizationServer);
}

export interface BuildAuthorizationUrlInput {
  metadata: ParsedOAuthMetadata;
  clientId: string;
  redirectUri: string;
  state: string;
  scopes?: string[];
  codeChallenge?: string;
  codeChallengeMethod?: "S256" | "plain";
  extraParams?: Record<string, string>;
}

// Standard-Parameter der Auth-URL, die extraParams NIE überschreiben dürfen.
const STANDARD_AUTH_PARAMS = new Set([
  "response_type",
  "client_id",
  "redirect_uri",
  "state",
  "scope",
  "code_challenge",
  "code_challenge_method",
]);

// Parst zusätzliche Authorization-Query-Parameter toleranterweise:
// Objekt → direkt, String → JSON.parse, ungültig/leer → undefined (kein Abbruch).
export function parseAuthorizationExtraParams(
  raw: unknown
): Record<string, string> | undefined {
  if (raw == null) return undefined;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
      return undefined;
    } catch {
      return undefined;
    }
  }
  if (typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, string>;
  }
  return undefined;
}

export function buildAuthorizationUrl(input: BuildAuthorizationUrlInput): string {
  const { metadata, clientId, redirectUri, state } = input;
  const scopes = input.scopes && input.scopes.length > 0 ? input.scopes : metadata.scopes;
  const url = new URL(metadata.authorizationEndpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  if (scopes.length > 0) {
    url.searchParams.set("scope", scopes.join(" "));
  }
  if (input.codeChallenge) {
    url.searchParams.set("code_challenge", input.codeChallenge);
    url.searchParams.set("code_challenge_method", input.codeChallengeMethod ?? "S256");
  }
  if (input.extraParams) {
    for (const [key, value] of Object.entries(input.extraParams)) {
      if (!STANDARD_AUTH_PARAMS.has(key)) {
        url.searchParams.set(key, value);
      }
    }
  }
  return url.toString();
}

export interface ExchangeAuthorizationCodeInput {
  metadata: ParsedOAuthMetadata;
  code: string;
  redirectUri: string;
  clientId: string;
  clientSecret?: string;
  codeVerifier?: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
}

export async function exchangeAuthorizationCode(
  input: ExchangeAuthorizationCodeInput,
  options: OAuthFlowOptions = {}
): Promise<OAuthTokenResponse> {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const fetchImpl = options.fetchImpl ?? fetch;

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: input.code,
    redirect_uri: input.redirectUri,
    client_id: input.clientId,
  });
  if (input.clientSecret) {
    body.set("client_secret", input.clientSecret);
  }
  if (input.codeVerifier) {
    body.set("code_verifier", input.codeVerifier);
  }

  const res = await fetchWithTimeout(
    fetchImpl,
    input.metadata.tokenEndpoint,
    {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        accept: "application/json",
      },
      body: body.toString(),
    },
    timeoutMs
  );

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.error) {
    const errCode = typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
    const errDesc = typeof data.error_description === "string" ? data.error_description : "";
    throw new OAuthMetadataError(
      `Token-Tausch fehlgeschlagen (${errCode}): ${errDesc || errCode}`
    );
  }
  if (typeof data.access_token !== "string" || data.access_token.length === 0) {
    throw new OAuthMetadataError("Kein access_token empfangen");
  }
  return {
    access_token: data.access_token,
    token_type: typeof data.token_type === "string" ? data.token_type : "Bearer",
    expires_in: typeof data.expires_in === "number" ? data.expires_in : undefined,
    refresh_token: typeof data.refresh_token === "string" ? data.refresh_token : undefined,
    scope: typeof data.scope === "string" ? data.scope : undefined,
  };
}

export interface RefreshAccessTokenInput {
  metadata: ParsedOAuthMetadata;
  refreshToken: string;
  clientId: string;
  clientSecret?: string;
  scopes?: string[];
}

export async function refreshAccessToken(
  input: RefreshAccessTokenInput,
  options: OAuthFlowOptions = {}
): Promise<OAuthTokenResponse> {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const fetchImpl = options.fetchImpl ?? fetch;

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: input.refreshToken,
    client_id: input.clientId,
  });
  if (input.clientSecret) {
    body.set("client_secret", input.clientSecret);
  }
  if (input.scopes && input.scopes.length > 0) {
    body.set("scope", input.scopes.join(" "));
  }

  const res = await fetchWithTimeout(
    fetchImpl,
    input.metadata.tokenEndpoint,
    {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        accept: "application/json",
      },
      body: body.toString(),
    },
    timeoutMs
  );

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.error) {
    const errCode = typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
    const errDesc = typeof data.error_description === "string" ? data.error_description : "";
    throw new OAuthMetadataError(
      `Token-Refresh fehlgeschlagen (${errCode}): ${errDesc || errCode}`
    );
  }
  if (typeof data.access_token !== "string" || data.access_token.length === 0) {
    throw new OAuthMetadataError("Kein access_token empfangen");
  }
  return {
    access_token: data.access_token,
    token_type: typeof data.token_type === "string" ? data.token_type : "Bearer",
    expires_in: typeof data.expires_in === "number" ? data.expires_in : undefined,
    refresh_token: typeof data.refresh_token === "string" ? data.refresh_token : undefined,
    scope: typeof data.scope === "string" ? data.scope : undefined,
  };
}

export interface OAuthServerEndpoints {
  oauth_authorization_endpoint?: string | null;
  oauth_token_endpoint?: string | null;
  oauth_issuer?: string | null;
  oauth_resource?: string | null;
  oauth_scopes?: string[] | null;
  endpoint_or_command?: string;
}

export async function resolveOAuthMetadata(
  server: OAuthServerEndpoints,
  options: OAuthFlowOptions = {}
): Promise<ParsedOAuthMetadata> {
  const hasStoredEndpoints = !!(
    server.oauth_authorization_endpoint &&
    server.oauth_token_endpoint &&
    server.oauth_issuer
  );
  if (hasStoredEndpoints) {
    const issuer = server.oauth_issuer as string;
    const scopes = server.oauth_scopes ?? [];
    return {
      resource: server.oauth_resource ?? "",
      authorizationServers: [issuer],
      scopes,
      issuer,
      authorizationEndpoint: server.oauth_authorization_endpoint as string,
      tokenEndpoint: server.oauth_token_endpoint as string,
      codeChallengeMethods: ["S256"],
      tokenEndpointAuthMethods: ["client_secret_post"],
      grantTypes: ["authorization_code", "refresh_token"],
      supportsPkce: true,
      supportsPublicClient: false,
      supportsDcr: false,
      supportsClientIdMetadataDocument: false,
    };
  }
  if (!server.endpoint_or_command) {
    throw new OAuthMetadataError("Kein Endpoint für OAuth-Discovery konfiguriert");
  }
  return discoverOAuthMetadata(server.endpoint_or_command, options);
}
