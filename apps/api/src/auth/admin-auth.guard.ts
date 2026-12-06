import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, JWTVerifyGetKey } from 'jose';
import { env } from '../config/env';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  private jwks?: JWTVerifyGetKey;
  private jwksKey?: string;

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const cfg = env();
    if (cfg.devAuthBypass) return true;
    const { region, userPoolId, clientId } = cfg.cognito;
    if (!region || !userPoolId) throw new UnauthorizedException('auth not configured');

    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers['authorization'];
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('missing bearer token');

    const issuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
    if (this.jwksKey !== issuer) {
      this.jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
      this.jwksKey = issuer;
    }
    try {
      const { payload } = await jwtVerify(token, this.jwks!, { issuer });
      const use = payload['token_use'];
      if (use !== 'access' && use !== 'id') throw new Error('bad token_use');
      if (clientId) {
        const aud = use === 'id' ? payload.aud : payload['client_id'];
        if (aud !== clientId) throw new Error('bad client');
      }
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('invalid token');
    }
  }
}
