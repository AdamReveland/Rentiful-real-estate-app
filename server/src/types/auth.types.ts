import { JwtPayload } from "jsonwebtoken";

export interface DecodedToken extends JwtPayload {
  sub: string;
  "cognito:groups"?: string[];
  "custom:role"?: string;
  token_use: string;
  iss: string;
  aud: string;
}
