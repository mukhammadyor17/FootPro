import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { clientKey } from './client-key';

/** Лимит по клиенту. req.ip учитывает прокси — см. TRUST_PROXY и ADR 0010. */
@Injectable()
export class ClientThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Request): Promise<string> {
    return Promise.resolve(clientKey(req.ip ?? 'unknown'));
  }
}
