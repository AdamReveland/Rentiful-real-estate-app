import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import jwksClient from "jwks-rsa";

interface DecodedToken extends JwtPayload {
  sub: string;
  "cognito:groups"?: string[];
  "custom:role"?: string;
  token_use: string;
  iss: string;
  aud: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: string;
        groups?: string[];
      };
    }
  }
}

// AWS Cognito configuration
const COGNITO_REGION = process.env.COGNITO_REGION;
const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID;
const COGNITO_CLIENT_ID = process.env.COGNITO_USER_POOL_CLIENT_ID;

if (!COGNITO_USER_POOL_ID || !COGNITO_CLIENT_ID) {
  throw new Error("Missing required Cognito environment variables");
}

// JWKS client for fetching public keys
const client = jwksClient({
  jwksUri: `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}/.well-known/jwks.json`,
});

// Get signing key from JWKS
const getSigningKey = (kid: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    client.getSigningKey(kid, (err, key) => {
      if (err) {
        reject(err);
      } else if (key) {
        const signingKey = key.getPublicKey();
        resolve(signingKey);
      } else {
        reject(new Error("No signing key found"));
      }
    });
  });
};

// Verify JWT token
const verifyToken = async (token: string): Promise<DecodedToken> => {
  const decoded = jwt.decode(token, { complete: true }) as any;

  if (!decoded) {
    throw new Error("Invalid token format");
  }

  const kid = decoded.header.kid;
  const signingKey = await getSigningKey(kid);

  return new Promise((resolve, reject) => {
    jwt.verify(
      token,
      signingKey,
      {
        algorithms: ["RS256"],
        issuer: `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_USER_POOL_ID}`,
      },
      (err, decoded) => {
        if (err) {
          reject(err);
        } else {
          if (
            decoded &&
            typeof decoded === "object" &&
            "client_id" in decoded &&
            decoded.client_id !== COGNITO_CLIENT_ID
          ) {
            reject(new Error("Invalid client_id in access token"));
          } else {
            resolve(decoded as DecodedToken);
          }
        }
      }
    );
  });
};

// TODO:Configure roles as AWS Cognito groups
export const authMiddleware = (allowedRoles: string[]) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ message: "Authorization header required" });
      return;
    }

    const token = authHeader.split(" ")[1];

    try {
      // Verify the token with AWS Cognito
      const decoded = await verifyToken(token);

      // Check token use (should be 'access' for API calls)
      if (decoded.token_use !== "access") {
        res
          .status(401)
          .json({ message: "Invalid token type. Access token required." });
        return;
      }

      // Extract user information
      const userGroups = decoded["cognito:groups"] || [];
      const hasGroupAccess = userGroups.some((group) =>
        allowedRoles.includes(group.toLowerCase())
      );

      if (!hasGroupAccess) {
        res.status(403).json({ message: "Access Denied" });
        return;
      }

      let userRole = "user";

      if (userGroups.length > 0 && userGroups.includes("tenant")) {
        userRole = "tenant";
      } else if (userGroups.length > 0 && userGroups.includes("manager")) {
        userRole = "manager";
      }

      req.user = {
        id: decoded.sub,
        role: userRole,
      };

      console.log("user role:", userRole.toLowerCase());
      console.log("allowed roles:", allowedRoles);
      // Check if user has required role or is in required groups
      next();
    } catch (error) {
      console.error("Token verification error:", error);
      res.status(401).json({ message: "Invalid or expired token" });
      return;
    }
  };
};
