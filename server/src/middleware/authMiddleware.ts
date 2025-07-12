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
const COGNITO_REGION = process.env.AWS_REGION || "us-east-1";
const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID;
const COGNITO_CLIENT_ID = process.env.COGNITO_CLIENT_ID;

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
        audience: COGNITO_CLIENT_ID,
      },
      (err, decoded) => {
        if (err) {
          reject(err);
        } else {
          resolve(decoded as DecodedToken);
        }
      }
    );
  });
};

// TODO:Configure roles as AWS Cognito groups
export const authMiddleware = (allowedRoles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authorization header required" });
    }

    const token = authHeader.split(" ")[1];

    try {
      // Verify the token with AWS Cognito
      const decoded = await verifyToken(token);

      // Check token use (should be 'access' for API calls)
      if (decoded.token_use !== "access") {
        return res
          .status(401)
          .json({ message: "Invalid token type. Access token required." });
      }

      // Extract user information
      const userRole = decoded["custom:role"] || "";
      // const userGroups = decoded["cognito:groups"] || [];

      req.user = {
        id: decoded.sub,
        role: userRole,
        // groups: userGroups,
      };

      // Check if user has required role or is in required groups
      const hasRoleAccess = allowedRoles.includes(userRole.toLowerCase());
      // const hasGroupAccess = userGroups.some((group) =>
      //   allowedRoles.includes(group.toLowerCase())
      // );

      if (!hasRoleAccess) {
        return res.status(403).json({ message: "Access Denied" });
      }

      next();
    } catch (error) {
      console.error("Token verification error:", error);
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
};
