// ============================================================
// GET /api/v1/templates — the account's message templates as Meta
// sees them right now (scope: messages:send)
//
// Returns name, language, status and category straight from Meta, not
// from the local copy. The category decides the price of a template
// message, and Meta can reclassify an approved UTILITY template as
// MARKETING without telling wacrm, so the local row goes stale. The
// backend polls this daily and alerts the owner on a change.
//
// Gated by `messages:send` on purpose: a key that may send templates
// may also see which ones exist and how they are classified, and it
// avoids asking the owner to mint a new key for a read-only check.
// ============================================================

import { requireApiKey } from '@/lib/auth/api-context';
import { ok, fail, toApiErrorResponse } from '@/lib/api/v1/respond';
import { decrypt } from '@/lib/whatsapp/encryption';
import { listMessageTemplates } from '@/lib/whatsapp/meta-api';

export async function GET(request: Request) {
  try {
    const ctx = await requireApiKey(request, 'messages:send');

    const { data: config } = await ctx.supabase
      .from('whatsapp_config')
      .select('waba_id, access_token')
      .eq('account_id', ctx.accountId)
      .maybeSingle();
    if (!config?.waba_id || !config.access_token) {
      return fail('whatsapp_not_configured', 'WhatsApp is not connected', 400);
    }

    let templates;
    try {
      templates = await listMessageTemplates({
        wabaId: config.waba_id as string,
        accessToken: decrypt(config.access_token as string),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Meta API error';
      return fail('meta_error', message, 502);
    }
    return ok(templates);
  } catch (err) {
    return toApiErrorResponse(err);
  }
}
