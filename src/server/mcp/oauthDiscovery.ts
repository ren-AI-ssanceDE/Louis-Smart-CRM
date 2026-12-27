import { z } from "zod";
import crypto from "node:crypto";

// OAuth-Autorisierungs-Metadaten nach der MCP-Autorisierungsspezifikation.
// Dieses Modul enthält ausschließlich Parsing und Validierung der beiden
// Discovery-Dokumente (oauth-protected-resource und oauth-authorization-server).
// Kein Netzwerk, keine Seiteneffekte — die Dokumente werden vom Aufrufer geladen.

export const oauthProtectedResourceSchema = z.object({
  resource: z.string().min(1),
  authorization_servers: z.array(z.string().min(1)).min(1),
  scopes_supported: z.array(z.string()).optional(),
  bearer_methods_supported: z.array(z.string()).optional(),
});

export const oauthAuthorizationServerSchema = z.object({
  issuer: z.string().min(1),
  authorization_endpoint: z.string().min(1),
  token_endpoint: z.string().min(1),
  registration_endpoint: z.string().optional(),
  revocation_endpoint: z.string().optional(),
  response_types_supported: z.array(z.string()).optional(),
  grant_types_supported: z.array(z.string()).optional(),
  code_challenge_methods_supported: z.array(z.string()).optional(),
  token_endpoint_auth_methods_supported: z.array(z.string()).optional(),
  scopes_supported: z.array(z.string()).optional(),
  client_id_metadata_document_supported: z.boolean().optional(),
  authorization_response_iss_parameter_supported: z.boolean().optional(),
  token_endpoint_auth_signing_alg_values_supported: z.array(z.string()).optional(),
});

export type OAuthProtectedResource = z.infer<typeof oauthProtectedResourceSchema>;
export type OAuthAuthorizationServer = z.infer<typeof oauthAuthorizationServerSchema>;

export interface ParsedOAuthMetadata {
  resource: string;
  authorizationServers: string[];
  scopes: string[];
  issuer: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  registrationEndpoint?: string;
  revocationEndpoint?: string;
  codeChallengeMethods: string[];
  tokenEndpointAuthMethods: string[];
  grantTypes: string[];
  supportsPkce: boolean;
  supportsPublicClient: boolean;
  supportsDcr: boolean;
  supportsClientIdMetadataDocument: boolean;
}

export class OAuthMetadataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OAuthMetadataError";
  }
}

function fail(
  documentName: string,
  error: { issues: Array<{ path: PropertyKey[]; message: string }> }
): never {
  const issue = error.issues[0];
  const path = issue.path.length > 0 ? issue.path.join(".") : "(root)";
  throw new OAuthMetadataError(`${documentName} ungültig: ${path} — ${issue.message}`);
}

export function parseOAuthMetadata(
  protectedResource: unknown,
  authorizationServer: unknown
): ParsedOAuthMetadata {
  const pr = oauthProtectedResourceSchema.safeParse(protectedResource);
  if (!pr.success) fail("oauth-protected-resource", pr.error);

  const as = oauthAuthorizationServerSchema.safeParse(authorizationServer);
  if (!as.success) fail("oauth-authorization-server", as.error);

  const prData = pr.data;
  const asData = as.data;

  const codeChallengeMethods = asData.code_challenge_methods_supported ?? [];
  const tokenEndpointAuthMethods = asData.token_endpoint_auth_methods_supported ?? [];
  const scopes =
    asData.scopes_supported && asData.scopes_supported.length > 0
      ? asData.scopes_supported
      : (prData.scopes_supported ?? []);

  return {
    resource: prData.resource,
    authorizationServers: prData.authorization_servers,
    scopes,
    issuer: asData.issuer,
    authorizationEndpoint: asData.authorization_endpoint,
    tokenEndpoint: asData.token_endpoint,
    registrationEndpoint: asData.registration_endpoint,
    revocationEndpoint: asData.revocation_endpoint,
    codeChallengeMethods,
    tokenEndpointAuthMethods,
    grantTypes: asData.grant_types_supported ?? [],
    supportsPkce: codeChallengeMethods.includes("S256"),
    supportsPublicClient: tokenEndpointAuthMethods.includes("none"),
    supportsDcr:
      typeof asData.registration_endpoint === "string" &&
      asData.registration_endpoint.length > 0,
    supportsClientIdMetadataDocument: asData.client_id_metadata_document_supported === true,
  };
}

// --- PKCE (S256) -------------------------------------------------------------

export function generateCodeVerifier(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function generateCodeChallenge(codeVerifier: string): string {
  return crypto.createHash("sha256").update(codeVerifier).digest("base64url");
}

// --- State (Erzeugung + Prüfung) --------------------------------------------

export interface OAuthStatePayload {
  tenantId: string;
  serverId: string;
  redirectUri?: string;
  codeVerifier?: string;
}

interface OAuthStateEnvelope {
  nonce: string;
  issuedAt: number;
  expiresAt: number;
  payload: OAuthStatePayload;
}

export class OAuthStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OAuthStateError";
  }
}

export function createOAuthState(
  payload: OAuthStatePayload,
  ttlMs = 10 * 60 * 1000,
  now = Date.now()
): string {
  const nonce = crypto.randomBytes(16).toString("hex");
  const envelope: OAuthStateEnvelope = {
    nonce,
    issuedAt: now,
    expiresAt: now + ttlMs,
    payload,
  };
  return Buffer.from(JSON.stringify(envelope), "utf8").toString("base64url");
}

export function verifyOAuthState(stateRaw: string, now = Date.now()): OAuthStatePayload {
  if (!stateRaw) throw new OAuthStateError("State fehlt");
  let envelope: unknown;
  try {
    envelope = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8"));
  } catch {
    throw new OAuthStateError("State ungültig");
  }
  const env = envelope as Partial<OAuthStateEnvelope>;
  if (
    !envelope ||
    typeof envelope !== "object" ||
    typeof env.nonce !== "string" ||
    env.nonce.length === 0
  ) {
    throw new OAuthStateError("State gefälscht oder unvollständig");
  }
  const validEnvelope = envelope as OAuthStateEnvelope;
  if (now > validEnvelope.expiresAt) {
    throw new OAuthStateError("State abgelaufen");
  }
  const payload = validEnvelope.payload;
  if (!payload || typeof payload.serverId !== "string" || payload.serverId.length === 0) {
    throw new OAuthStateError("State-Payload unvollständig");
  }
  return payload;
}

// --- Redirect ----------------------------------------------------------------

export function buildOAuthRedirectUri(baseUrl: string): string {
  return `${baseUrl.replace(/\/$/, "")}/api/mcp/oauth/callback`;
}
