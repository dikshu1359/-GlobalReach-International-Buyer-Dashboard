import nodemailer from 'nodemailer';

export interface EmailDispatchPayload {
  to: string;
  fullName: string;
  resetUrl: string;
  expiresMinutes: number;
}

type ParsedEmailConfig =
  | {
      kind: 'resend';
      apiKey: string;
      from: string;
    }
  | {
      kind: 'smtp';
      transport:
        | string
        | {
            host: string;
            port: number;
            secure?: boolean;
            auth?: { user: string; pass: string };
          };
      from: string;
    };

let customTestSender: ((payload: EmailDispatchPayload) => Promise<void>) | null =
  null;

export function setMailSenderForTests(
  fn: ((payload: EmailDispatchPayload) => Promise<void>) | null,
): void {
  customTestSender = fn;
}

function parseEmailConfig(): ParsedEmailConfig | null {
  const raw = process.env.EMAIL_SERVICE_CONFIG?.trim();
  if (!raw) return null;

  if (raw.startsWith('re_')) {
    return {
      kind: 'resend',
      apiKey: raw,
      from:
        process.env.EMAIL_FROM?.trim() ||
        'GLOBALREACH Security <onboarding@resend.dev>',
    };
  }

  if (raw.startsWith('smtp://') || raw.startsWith('smtps://')) {
    return {
      kind: 'smtp',
      transport: raw,
      from:
        process.env.EMAIL_FROM?.trim() ||
        'GLOBALREACH Security <no-reply@globalreach.app>',
    };
  }

  try {
    const parsed = JSON.parse(raw) as {
      provider?: string;
      apiKey?: string;
      host?: string;
      port?: number;
      secure?: boolean;
      auth?: { user?: string; pass?: string };
      from?: string;
    };

    if (
      parsed &&
      (parsed.provider === 'resend' ||
        (typeof parsed.apiKey === 'string' && parsed.apiKey.startsWith('re_'))) &&
      typeof parsed.apiKey === 'string' &&
      parsed.apiKey.trim()
    ) {
      return {
        kind: 'resend',
        apiKey: parsed.apiKey.trim(),
        from:
          parsed.from?.trim() ||
          process.env.EMAIL_FROM?.trim() ||
          'GLOBALREACH Security <onboarding@resend.dev>',
      };
    }

    if (!parsed || typeof parsed.host !== 'string' || !parsed.host.trim()) {
      return null;
    }

    return {
      kind: 'smtp',
      transport: {
        host: parsed.host.trim(),
        port: Number(parsed.port) || 587,
        secure: Boolean(parsed.secure),
        auth:
          parsed.auth?.user && parsed.auth?.pass
            ? { user: parsed.auth.user, pass: parsed.auth.pass }
            : undefined,
      },
      from:
        parsed.from?.trim() ||
        process.env.EMAIL_FROM?.trim() ||
        parsed.auth?.user ||
        'GLOBALREACH Security <no-reply@globalreach.app>',
    };
  } catch {
    return null;
  }
}

export function isEmailConfigured(): boolean {
  if (customTestSender) return true;
  return parseEmailConfig() !== null;
}

function buildResetEmailContent(payload: EmailDispatchPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const safeName = payload.fullName.replace(/[<>]/g, '');
  return {
    subject: 'Reset your GLOBALREACH password',
    text: [
      `Hello ${safeName},`,
      '',
      'We received a request to reset your GLOBALREACH workspace password.',
      `Open this link within ${payload.expiresMinutes} minutes to set a new password:`,
      payload.resetUrl,
      '',
      'If you did not request this change, you can safely ignore this message.',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; color: #252447; max-width: 520px; margin: 0 auto; padding: 24px;">
        <h2 style="margin: 0 0 12px; color: #252447;">Reset your GLOBALREACH password</h2>
        <p style="font-size: 14px; line-height: 1.5; color: #475569;">Hello ${safeName},</p>
        <p style="font-size: 14px; line-height: 1.5; color: #475569;">
          Use the button below to choose a new password for your GLOBALREACH workspace. This link expires in ${payload.expiresMinutes} minutes.
        </p>
        <p style="margin: 24px 0;">
          <a href="${payload.resetUrl}" style="display: inline-block; padding: 12px 20px; background: #635BFF; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 12px; color: #64748b;">
          If the button does not work, copy and paste this URL into your browser:<br />
          <span>${payload.resetUrl}</span>
        </p>
        <p style="font-size: 12px; color: #94a3b8; margin-top: 20px;">
          If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    `,
  };
}

export async function sendPasswordResetEmail(
  payload: EmailDispatchPayload,
): Promise<void> {
  if (customTestSender) {
    await customTestSender(payload);
    return;
  }

  const config = parseEmailConfig();
  if (!config) {
    throw new Error(
      'Email delivery is not configured on the server. Set EMAIL_SERVICE_CONFIG.',
    );
  }

  const content = buildResetEmailContent(payload);

  if (config.kind === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.from,
        to: [payload.to],
        subject: content.subject,
        text: content.text,
        html: content.html,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      let detail = `Resend returned HTTP ${res.status}`;
      try {
        const body = (await res.json()) as { message?: string };
        if (body?.message) detail = body.message;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(`Email provider error: ${detail}`);
    }
    return;
  }

  const transporter = nodemailer.createTransport(config.transport);
  await transporter.sendMail({
    from: config.from,
    to: payload.to,
    subject: content.subject,
    text: content.text,
    html: content.html,
  });
}
