import http from "node:http";
import crypto from "node:crypto";
import { URL } from "node:url";

// Lokaler Autorisierungsserver als Testhilfe. Stellt die Discovery-Metadaten,
// einen Autorisierungs- und einen Token-Endpunkt bereit und prüft PKCE (S256).
// Nur in Tests importiert — kein Produktivcode, kein Produktiv-Netzwerk.

export interface OAuthTestServerOptions {
  scopes?: string[];
  accessTokenLifetimeSeconds?: number;
  authorizationCodeLifetimeMs?: number;
  issueRefreshToken?: boolean;
}

interface StoredAuthorizationCode {
  codeChallenge: string;
  codeChallengeMethod: string;
  redirectUri: string;
  expiresAt: number;
}

export interface OAuthTestServer {
  port: number;
  baseUrl: string;
  receivedRefreshTokens: string[];
  close(): Promise<void>;
}

export function startOAuthTestServer(
  options: OAuthTestServerOptions = {}
): Promise<OAuthTestServer> {
  const scopes = options.scopes ?? ["read", "write"];
  const accessTokenLifetimeSeconds = options.accessTokenLifetimeSeconds ?? 3600;
  const authorizationCodeLifetimeMs = options.authorizationCodeLifetimeMs ?? 5 * 60 * 1000;
  const issueRefreshToken = options.issueRefreshToken ?? true;

  const codes = new Map<string, StoredAuthorizationCode>();
  const receivedRefreshTokens: string[] = [];

  const baseOf = (req: http.IncomingMessage): string => {
    const host = req.headers.host ?? "127.0.0.1";
    return `http://${host}`;
  };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", baseOf(req));
    const base = baseOf(req);

    if (url.pathname === "/.well-known/oauth-protected-resource") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          resource: `${base}/mcp`,
          authorization_servers: [base],
          scopes_supported: scopes,
          bearer_methods_supported: ["header"],
        })
      );
      return;
    }

    if (url.pathname === "/.well-known/oauth-authorization-server") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          issuer: base,
          authorization_endpoint: `${base}/authorize`,
          token_endpoint: `${base}/token`,
          response_types_supported: ["code"],
          grant_types_supported: ["authorization_code", "refresh_token"],
          code_challenge_methods_supported: ["S256"],
          token_endpoint_auth_methods_supported: ["none", "client_secret_post"],
          scopes_supported: scopes,
          authorization_response_iss_parameter_supported: false,
          client_id_metadata_document_supported: false,
        })
      );
      return;
    }

    if (url.pathname === "/authorize") {
      const redirectUri = url.searchParams.get("redirect_uri");
      const state = url.searchParams.get("state") ?? "";
      const codeChallenge = url.searchParams.get("code_challenge") ?? "";
      const codeChallengeMethod = url.searchParams.get("code_challenge_method") ?? "plain";

      if (!redirectUri) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "invalid_request", error_description: "redirect_uri fehlt" }));
        return;
      }

      const code = crypto.randomBytes(16).toString("hex");
      codes.set(code, {
        codeChallenge,
        codeChallengeMethod,
        redirectUri,
        expiresAt: Date.now() + authorizationCodeLifetimeMs,
      });

      const redirect = new URL(redirectUri);
      redirect.searchParams.set("code", code);
      if (state) redirect.searchParams.set("state", state);
      res.writeHead(302, { location: redirect.toString() });
      res.end();
      return;
    }

    if (url.pathname === "/token") {
      let body = "";
      req.on("data", (chunk: Buffer) => {
        body += chunk.toString("utf8");
      });
      req.on("end", () => {
        const params = new URLSearchParams(body);
        const grantType = params.get("grant_type");

        if (grantType === "refresh_token") {
          receivedRefreshTokens.push(params.get("refresh_token") ?? "");
          const token: Record<string, unknown> = {
            access_token: `refresh_${crypto.randomBytes(8).toString("hex")}`,
            token_type: "Bearer",
            expires_in: accessTokenLifetimeSeconds,
          };
          if (issueRefreshToken) {
            // Rotation: jeder Refresh liefert einen neuen Refresh-Token (S18).
            token.refresh_token = crypto.randomBytes(16).toString("hex");
          }
          res.writeHead(200, { "content-type": "application/json" });
          res.end(JSON.stringify(token));
          return;
        }

        const code = params.get("code");
        const codeVerifier = params.get("code_verifier") ?? "";
        const redirectUri = params.get("redirect_uri");

        const stored = code ? codes.get(code) : undefined;
        if (!code || !stored || Date.now() > stored.expiresAt) {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(
            JSON.stringify({ error: "invalid_grant", error_description: "code ungültig oder abgelaufen" })
          );
          return;
        }
        if (stored.redirectUri !== redirectUri) {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(
            JSON.stringify({ error: "invalid_grant", error_description: "redirect_uri mismatch" })
          );
          return;
        }
        if (stored.codeChallengeMethod === "S256") {
          const expected = crypto
            .createHash("sha256")
            .update(codeVerifier)
            .digest("base64url");
          if (expected !== stored.codeChallenge) {
            res.writeHead(400, { "content-type": "application/json" });
            res.end(
              JSON.stringify({ error: "invalid_grant", error_description: "PKCE verification failed" })
            );
            return;
          }
        }

        codes.delete(code);

        const token: Record<string, unknown> = {
          access_token: crypto.randomBytes(16).toString("hex"),
          token_type: "Bearer",
          expires_in: accessTokenLifetimeSeconds,
        };
        if (issueRefreshToken) {
          token.refresh_token = crypto.randomBytes(16).toString("hex");
        }
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(token));
      });
      return;
    }

    if (url.pathname === "/mcp") {
      res.writeHead(401, {
        "www-authenticate": `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource"`,
        "content-type": "application/json",
      });
      res.end(JSON.stringify({ detail: "OAuth bearer token required" }));
      return;
    }

    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
  });

  return new Promise<OAuthTestServer>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      resolve({
        port,
        baseUrl: `http://127.0.0.1:${port}`,
        receivedRefreshTokens,
        close(): Promise<void> {
          return new Promise<void>((res, rej) => {
            server.close((err) => (err ? rej(err) : res()));
          });
        },
      });
    });
  });
}
