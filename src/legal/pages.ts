import { FastifyInstance } from 'fastify';

const baseStyle = `
  :root{color-scheme:light dark;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  body{max-width:760px;margin:0 auto;padding:48px 24px;line-height:1.65}
  h1{line-height:1.2} h2{margin-top:2rem} a{color:#0a84ff}
  .muted{opacity:.68}.card{padding:18px 20px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:16px}
`;

function page(title: string, body: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · SureOS</title><style>${baseStyle}</style></head><body><a href="/">SureOS</a>${body}<p class="muted">Last updated: July 14, 2026 · Contact: <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a></p></body></html>`;
}

export async function legalRoutes(app: FastifyInstance) {
  app.get('/', async (_request, reply) => reply.type('text/html').send(page('SureOS Capture', `
    <h1>SureOS Capture</h1><p>Capture, OCR, translate, summarize and transcribe on macOS—with every sensitive action initiated by you.</p>
    <div class="card"><a href="/support">Support</a> · <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Use</a> · <a href="/account-deletion">Account Deletion</a></div>`)));

  app.get('/support', async (_request, reply) => reply.type('text/html').send(page('Support', `
    <h1>SureOS Support</h1><p>For product support, billing questions, accessibility requests or privacy questions, email <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>.</p>
    <h2>Subscriptions</h2><p>Subscriptions are billed by Apple. You can manage or cancel them in App Store account settings. Restoring purchases is available in SureOS Capture settings.</p>
    <h2>Account deletion</h2><p>In the app, open Settings → Account → Delete Account. See the <a href="/account-deletion">deletion guide</a>.</p>`)));

  app.get('/privacy', async (_request, reply) => reply.type('text/html').send(page('Privacy Policy', `
    <h1>Privacy Policy</h1><p>SureOS Capture processes only the data needed to provide features you choose to use.</p>
    <h2>Data we process</h2><p>Account email, subscription entitlement, usage counters, and content you explicitly submit for AI processing. Camera, microphone, screen, clipboard, and selected-file content are accessed only after your action and applicable system permission.</p>
    <h2>Purpose and sharing</h2><p>Content is sent only to the AI provider you select or to SureOS Cloud to fulfill your request. We do not sell personal data, use it for cross-app tracking, or serve targeted advertising.</p>
    <h2>Storage and security</h2><p>Provider API keys are stored in the macOS Keychain. Capture content is not retained by SureOS Cloud after processing. Account and entitlement records are retained while the account is active and deleted when you delete the account, subject to legal and fraud-prevention obligations.</p>
    <h2>Your choices</h2><p>You may use basic local workflows without an account, revoke permissions in System Settings, remove provider keys, or delete your account in the app.</p>
    <h2>International processing</h2><p>Services may process data in regions where our infrastructure and selected providers operate. Applicable safeguards and provider terms apply.</p>`)));

  app.get('/terms', async (_request, reply) => reply.type('text/html').send(page('Terms of Use', `
    <h1>Terms of Use</h1><p>These terms supplement the <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Apple Standard EULA</a>. By using SureOS Capture you agree to both.</p>
    <h2>Service</h2><p>You are responsible for content you submit, permissions you grant, and compliance with third-party AI provider terms. Do not submit unlawful content or content you lack authority to process.</p>
    <h2>Free and Pro</h2><p>The free plan includes limited daily cloud requests. SureOS Capture Pro is an auto-renewable monthly subscription that unlocks the limits and features displayed before purchase. Price and billing period are shown by the App Store before confirmation.</p>
    <h2>Renewal and cancellation</h2><p>Payment is charged to your Apple Account. The subscription renews automatically unless canceled at least 24 hours before the current period ends. Manage or cancel it in App Store account settings. Refunds are handled by Apple under its policies.</p>
    <h2>Availability</h2><p>We may update or discontinue features for security, legal, technical, or product reasons. The service is provided without guarantees beyond rights that cannot be excluded by applicable law.</p>`)));

  app.get('/account-deletion', async (_request, reply) => reply.type('text/html').send(page('Account Deletion', `
    <h1>Delete your SureOS account</h1><p>Open SureOS Capture → Settings → Account → Delete Account, then confirm. The app sends an authenticated deletion request and signs you out.</p>
    <p>Deletion removes the account, cloud usage history, sessions, and subscription-to-account association. It does not cancel an App Store subscription; cancel that separately in Apple subscription settings.</p>
    <p>If you cannot access the app, email support from the account email address and request deletion.</p>`)));
}
