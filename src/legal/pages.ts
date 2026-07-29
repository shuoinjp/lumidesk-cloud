import { FastifyInstance, FastifyRequest } from 'fastify';

type Locale = 'en' | 'ja' | 'ko' | 'zh-Hans' | 'zh-Hant';
type PageKey = 'home' | 'support' | 'privacy' | 'terms' | 'deletion';

const baseStyle = `
  :root{color-scheme:light dark;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  body{max-width:820px;margin:0 auto;padding:48px 24px;line-height:1.65}
  h1{line-height:1.2} h2{margin-top:2rem} h3{margin:1.3rem 0 .25rem} a{color:#0a84ff}
  .muted{opacity:.68}.card{padding:18px 20px;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:16px}
  .nav{display:flex;gap:.65rem;flex-wrap:wrap;margin-bottom:2rem}.nav a{text-decoration:none}
  .products{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.products .card h3{margin-top:0}
`;

const localeLabels: Record<Locale, string> = {
  en: 'English', ja: '日本語', ko: '한국어', 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文',
};

const pageNames: Record<Locale, Record<PageKey, string>> = {
  en: { home: 'Products', support: 'Support', privacy: 'Privacy', terms: 'Terms', deletion: 'Account Deletion' },
  ja: { home: '製品', support: 'サポート', privacy: 'プライバシー', terms: '利用規約', deletion: 'アカウント削除' },
  ko: { home: '제품', support: '지원', privacy: '개인정보', terms: '이용 약관', deletion: '계정 삭제' },
  'zh-Hans': { home: '产品', support: '支持', privacy: '隐私', terms: '使用条款', deletion: '账户删除' },
  'zh-Hant': { home: '產品', support: '支援', privacy: '隱私', terms: '使用條款', deletion: '帳戶刪除' },
};

const updated: Record<Locale, string> = {
  en: 'Last updated: July 15, 2026', ja: '最終更新日：2026年7月15日', ko: '최종 업데이트: 2026년 7월 15일',
  'zh-Hans': '最后更新：2026年7月15日', 'zh-Hant': '最後更新：2026年7月15日',
};

const sureFollowPrivacy: Record<Locale, string> = {
  en: '<h2>返事まだ？</h2><p>The dedicated privacy policy for the local-first customer follow-up app is available at <a href="/privacy/henji-mada">/privacy/henji-mada</a>.</p>',
  ja: '<h2>返事まだ？</h2><p>ローカルファーストの顧客フォローアプリに関する専用のプライバシーポリシーは、<a href="/privacy/henji-mada">/privacy/henji-mada</a>をご覧ください。</p>',
  ko: '<h2>返事まだ？</h2><p>로컬 우선 고객 후속 조치 앱의 전용 개인정보 처리방침은 <a href="/privacy/henji-mada">/privacy/henji-mada</a>에서 확인할 수 있습니다.</p>',
  'zh-Hans': '<h2>返事まだ？</h2><p>本地优先客户跟进应用的专用隐私政策请见 <a href="/privacy/henji-mada">/privacy/henji-mada</a>。</p>',
  'zh-Hant': '<h2>返事まだ？</h2><p>本機優先客戶跟進 App 的專用隱私政策請見 <a href="/privacy/henji-mada">/privacy/henji-mada</a>。</p>',
};

const henjiMadaPrivacy: Record<Locale, string> = {
  en: `<h1>返事まだ？ Privacy Policy</h1><p class="muted">Last updated: July 29, 2026</p><p>返事まだ？ is a local-first customer follow-up app. It does not require an account, cloud sync, analytics, advertising, or tracking.</p><h2>Data stored on your device</h2><p>The app stores customer or company names, optional contact names, notes, follow-up dates, status, and notification preferences that you enter. This information remains on your device. The widget reads only local summary counts through the device App Group and does not display notes.</p><p>If you explicitly choose “Save to 返事まだ？” in the iOS Share Sheet, the selected image is copied only into this device's shared app storage. It is not uploaded or analyzed by AI.</p><h2>No third-party AI or remote transfer</h2><p>返事まだ？ does not send customer names, contact names, notes, follow-up dates, notification preferences, or shared images to OpenAI, Google, Anthropic, SureOS Cloud, another third-party AI service, or any remote server. It contains no third-party AI, analytics, advertising, tracking, or cloud-sync service.</p><p>Local notifications are scheduled by iOS on your device. The optional Restore Purchase action is handled by Apple's App Store solely to restore a former non-consumable purchase; the app does not provide customer follow-up data to Apple for that action.</p><h2>Your choices</h2><p>You can edit or delete follow-ups in the app at any time. Deleting the app removes its local app data according to iOS behavior. JSON and CSV export are available so you can retain a copy of your own follow-up data.</p><h2>Contact</h2><p>For privacy or support questions, contact <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>.</p>`,
  ja: `<h1>返事まだ？ プライバシーポリシー</h1><p class="muted">最終更新日：2026年7月29日</p><p>「返事まだ？」は、ローカルファーストの顧客フォローアプリです。アカウント、クラウド同期、分析、広告、トラッキングは必要とせず、使用しません。</p><h2>端末に保存されるデータ</h2><p>入力した顧客名または会社名、任意の担当者名、メモ、フォロー日、ステータス、通知設定は、この端末にのみ保存されます。ウィジェットは端末のApp Groupを通じてローカルの集計件数だけを読み取り、メモは表示しません。</p><p>iOSの共有シートで「返事まだ？に保存」を明示的に選んだ場合、選択した画像はこの端末の共有Appストレージにのみコピーされます。アップロードやAIによる解析は行いません。</p><h2>第三者AI・外部サーバーへの送信なし</h2><p>「返事まだ？」は、顧客名、担当者名、メモ、フォロー日、通知設定、共有した画像を、OpenAI、Google、Anthropic、SureOS Cloud、その他の第三者AIサービス、または外部サーバーへ送信しません。第三者AI、分析、広告、トラッキング、クラウド同期のサービスは含まれません。</p><p>ローカル通知は端末上でiOSがスケジュールします。任意の「購入を復元」は、以前の買い切り購入を復元する目的だけでAppleのApp Storeが処理します。この操作のために顧客フォローデータをAppleへ提供することはありません。</p><h2>利用者の選択</h2><p>アプリ内でフォロー項目をいつでも編集または削除できます。アプリを削除すると、iOSの動作に従ってローカルのアプリデータが削除されます。ご自身のフォローデータを保持できるよう、JSONとCSVの書き出しを提供しています。</p><h2>お問い合わせ</h2><p>プライバシーまたはサポートについては、<a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>へご連絡ください。</p>`,
  ko: `<h1>返事まだ？ 개인정보 처리방침</h1><p class="muted">최종 업데이트: 2026년 7월 29일</p><p>返事まだ？는 로컬 우선 고객 후속 조치 앱입니다. 계정, 클라우드 동기화, 분석, 광고 또는 추적을 요구하거나 사용하지 않습니다.</p><h2>기기에 저장되는 데이터</h2><p>입력한 고객 또는 회사 이름, 선택 연락처 이름, 메모, 후속 조치 날짜, 상태 및 알림 설정은 이 기기에만 저장됩니다. 위젯은 기기의 App Group을 통해 로컬 요약 수만 읽으며 메모는 표시하지 않습니다.</p><p>iOS 공유 시트에서 ‘返事まだ？에 저장’을 명시적으로 선택하면 선택한 이미지는 이 기기의 공유 앱 저장 공간에만 복사됩니다. 업로드하거나 AI로 분석하지 않습니다.</p><h2>타사 AI 또는 원격 전송 없음</h2><p>返事まだ？는 고객 이름, 연락처 이름, 메모, 후속 조치 날짜, 알림 설정 또는 공유한 이미지를 OpenAI, Google, Anthropic, SureOS Cloud, 다른 타사 AI 서비스 또는 외부 서버로 전송하지 않습니다. 타사 AI, 분석, 광고, 추적 또는 클라우드 동기화 서비스를 포함하지 않습니다.</p><p>로컬 알림은 기기에서 iOS가 예약합니다. 선택 사항인 구매 복원은 이전 일회성 구매를 복원하기 위해서만 Apple App Store에서 처리하며, 이 작업을 위해 고객 후속 조치 데이터를 Apple에 제공하지 않습니다.</p><h2>사용자 선택</h2><p>앱에서 언제든지 후속 조치를 편집하거나 삭제할 수 있습니다. 앱을 삭제하면 iOS 동작에 따라 로컬 앱 데이터가 삭제됩니다. JSON 및 CSV 내보내기를 제공하므로 자신의 후속 조치 데이터를 보관할 수 있습니다.</p><h2>문의</h2><p>개인정보 또는 지원 문의: <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a></p>`,
  'zh-Hans': `<h1>返事まだ？隐私政策</h1><p class="muted">最后更新：2026年7月29日</p><p>“返事まだ？”是一款本地优先的客户跟进应用。不需要账户，也不使用云同步、分析、广告或跟踪。</p><h2>保存在本机的数据</h2><p>你输入的客户或公司名称、可选联系人名称、备注、跟进日期、状态和通知偏好只保存在本机。Widget 仅通过本机 App Group 读取本地汇总数量，不展示备注。</p><p>如果你在 iOS 共享表中明确选择“保存到返事まだ？”，所选图片只会复制到本机的共享 App 存储中，不会上传，也不会被 AI 分析。</p><h2>不发送到第三方 AI 或远程服务器</h2><p>“返事まだ？”不会将客户名称、联系人名称、备注、跟进日期、通知偏好或分享的图片发送给 OpenAI、Google、Anthropic、SureOS Cloud、其他第三方 AI 服务或任何外部服务器。应用不包含第三方 AI、分析、广告、跟踪或云同步服务。</p><p>本地通知由设备上的 iOS 安排。可选的“恢复购买”仅由 Apple App Store 用于恢复以前的一次性购买；应用不会为此向 Apple 提供客户跟进数据。</p><h2>你的选择</h2><p>你可以随时在应用内编辑或删除跟进事项。删除应用后，本地 App 数据将按 iOS 的行为删除。应用提供 JSON 和 CSV 导出，便于你保留自己的跟进数据。</p><h2>联系我们</h2><p>如有隐私或支持问题，请联系 <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>。</p>`,
  'zh-Hant': `<h1>返事まだ？隱私權政策</h1><p class="muted">最後更新：2026年7月29日</p><p>「返事まだ？」是一款本機優先的客戶跟進 App。不需要帳號，也不使用雲端同步、分析、廣告或追蹤。</p><h2>保存在本機的資料</h2><p>你輸入的客戶或公司名稱、選用聯絡人名稱、備註、跟進日期、狀態與通知偏好只保存在本機。Widget 僅透過本機 App Group 讀取本機彙總數量，不顯示備註。</p><p>若你在 iOS 分享表中明確選擇「儲存到返事まだ？」，所選圖片只會複製到本機的共享 App 儲存空間，不會上傳，也不會由 AI 解析。</p><h2>不傳送至第三方 AI 或遠端伺服器</h2><p>「返事まだ？」不會將客戶名稱、聯絡人名稱、備註、跟進日期、通知偏好或分享的圖片傳送給 OpenAI、Google、Anthropic、SureOS Cloud、其他第三方 AI 服務或任何外部伺服器。App 不包含第三方 AI、分析、廣告、追蹤或雲端同步服務。</p><p>本機通知由裝置上的 iOS 排程。選用的「回復購買」僅由 Apple App Store 用於回復先前的一次性購買；App 不會為此向 Apple 提供客戶跟進資料。</p><h2>你的選擇</h2><p>你可隨時在 App 內編輯或刪除跟進項目。刪除 App 後，本機 App 資料會依 iOS 的行為刪除。App 提供 JSON 和 CSV 匯出，方便你保留自己的跟進資料。</p><h2>聯絡我們</h2><p>如有隱私或支援問題，請聯絡 <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>。</p>`,
};

function localeFrom(request: FastifyRequest): Locale {
  const query = request.query as { lang?: string };
  const requested = query?.lang;
  if (requested && Object.prototype.hasOwnProperty.call(localeLabels, requested)) return requested as Locale;
  const language = String(request.headers['accept-language'] || '').toLowerCase();
  if (language.includes('zh-tw') || language.includes('zh-hk') || language.includes('zh-hant')) return 'zh-Hant';
  if (language.includes('zh')) return 'zh-Hans';
  if (language.includes('ja')) return 'ja';
  if (language.includes('ko')) return 'ko';
  return 'en';
}

function href(path: string, locale: Locale) {
  return `${path}?lang=${encodeURIComponent(locale)}`;
}

function navigation(locale: Locale) {
  const names = pageNames[locale];
  return `<nav class="nav">
    <a href="${href('/', locale)}">SureOS ${names.home}</a>
    <a href="${href('/support', locale)}">${names.support}</a>
    <a href="${href('/privacy', locale)}">${names.privacy}</a>
    <a href="${href('/terms', locale)}">${names.terms}</a>
    <a href="${href('/account-deletion', locale)}">${names.deletion}</a>
  </nav>`;
}

function languagePicker(path: string, current: Locale) {
  return `<p class="muted">${(Object.keys(localeLabels) as Locale[]).map((locale) =>
    locale === current ? `<strong>${localeLabels[locale]}</strong>` : `<a href="${href(path, locale)}">${localeLabels[locale]}</a>`,
  ).join(' · ')}</p>`;
}

function page(title: string, body: string, locale: Locale, path: string) {
  const localizedBody = path === '/privacy' ? `${body}${sureFollowPrivacy[locale]}` : body;
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · SureOS</title><style>${baseStyle}</style></head><body>${navigation(locale)}${localizedBody}${languagePicker(path, locale)}<p class="muted">${updated[locale]} · <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a></p></body></html>`;
}

const content: Record<Locale, Record<PageKey, string>> = {
  en: {
    home: `<h1>SureOS Apps</h1><p>A focused family of privacy-conscious productivity apps for Mac, iPhone and iPad. Sensitive actions require your initiation and the permissions shown by Apple.</p>
      <div class="products"><div class="card"><h3>SureOS Capture</h3><p>Capture, OCR, translate, summarize and transcribe. Free basics with optional Pro subscription.</p></div><div class="card"><h3>SureOS Control</h3><p>A free companion for connecting to a SureOS host that you configure.</p></div><div class="card"><h3>SureOS Automate</h3><p>Build and run user-approved workflows inside the Mac App Sandbox.</p></div><div class="card"><h3>SureOS Creator</h3><p>Analyze selected media and prepare local creation and export plans.</p></div><div class="card"><h3>SureOS Agent</h3><p>An optional advanced Mac helper distributed separately from the Mac App Store.</p></div></div>`,
    support: `<h1>SureOS Support</h1><p>For product, billing, accessibility or privacy support, email <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>. Include the app name, version, Apple platform and a description of the issue. Do not send passwords, API keys or sensitive content.</p>
      <h2>Capture subscriptions</h2><p>SureOS Capture subscriptions are billed by Apple. Manage or cancel them in App Store account settings and restore purchases from Capture settings. Control is a free companion and does not require a separate purchase.</p>
      <h2>Automate, Creator and Agent</h2><p>Automate and Creator operate on content and workflows you select. SureOS Agent is a separately distributed advanced helper; install it only from an official SureOS source and review requested macOS permissions.</p>
      <h2>Account deletion</h2><p>Capture users can open Settings → Account → Delete Account. See the <a href="${href('/account-deletion', 'en')}">deletion guide</a>.</p>`,
    privacy: `<h1>Privacy Policy</h1><p>SureOS apps process only the data needed for features you choose to use. We do not sell personal data, use it for cross-app tracking or serve targeted advertising.</p>
      <h2>SureOS Capture</h2><p>We may process account email, subscription entitlement, usage counters and content you explicitly submit for AI processing. Camera, microphone, screen, clipboard and selected-file content are accessed only after your action and applicable system permission. Provider API keys are stored in the macOS Keychain. Capture content is not retained by SureOS Cloud after processing.</p>
      <h2>SureOS Control</h2><p>Control stores the pairing endpoint and credential in protected device storage and connects only to a SureOS host you configure. Commands and device data are exchanged with that host to perform actions you request.</p>
      <h2>SureOS Automate and Creator</h2><p>Automate stores workflows locally and performs only user-initiated, sandbox-authorized actions. Creator reads media you select and prepares local analysis or export plans; it does not publish content automatically.</p>
      <h2>SureOS Agent</h2><p>Agent uses only macOS permissions you grant for requested local automation. It is distributed separately because advanced system integrations may not fit Mac App Store sandbox limits. It does not secretly upload files or activity.</p>
      <h2>Storage, providers and your choices</h2><p>Content is sent only to the provider you select or SureOS Cloud to fulfill your request. You can revoke permissions, remove provider keys, unpair Control or delete local app data. Account and entitlement records are retained while the account is active and deleted upon account deletion, subject to legal and fraud-prevention obligations. Processing may occur where our infrastructure and selected providers operate.</p>`,
    terms: `<h1>Terms of Use</h1><p>These terms apply to the SureOS app family and supplement the <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Apple Standard EULA</a> for App Store downloads.</p>
      <h2>Responsible use</h2><p>You are responsible for content you process, hosts you connect, workflows you run, permissions you grant and compliance with third-party provider terms. Do not process unlawful content or content you lack authority to use.</p>
      <h2>Products and purchases</h2><p>Capture provides free basics and an optional auto-renewable Pro subscription. Control is a free companion included with supported SureOS services. Any current or future Automate or Creator purchase is shown by the App Store before confirmation. Agent is licensed and distributed separately from the Mac App Store.</p>
      <h2>Renewal and cancellation</h2><p>App Store payments are charged to your Apple Account. Auto-renewable subscriptions continue unless canceled at least 24 hours before the current period ends. Manage or cancel them in App Store account settings. Refunds are handled by Apple under its policies.</p>
      <h2>Availability</h2><p>We may update or discontinue features for security, legal, technical or product reasons. Services are provided without guarantees beyond rights that cannot be excluded by applicable law.</p>`,
    deletion: `<h1>Delete your SureOS account</h1><p>SureOS Capture → Settings → Account → Delete Account sends an authenticated deletion request and signs you out.</p><p>Deletion removes the account, cloud usage history, sessions and subscription-to-account association. It does not cancel an App Store subscription; cancel that separately in Apple subscription settings.</p><p>Control, Automate, Creator and Agent do not currently create separate SureOS Cloud accounts. Unpair Control and remove local app data or uninstall the app to clear their local information. If you cannot access Capture, email support from the account email address and request deletion.</p>`,
  },
  ja: {
    home: `<h1>SureOS アプリ</h1><p>Mac、iPhone、iPad向けの、プライバシーに配慮した生産性アプリ群です。機密性の高い操作は、ユーザーによる開始とAppleが表示する権限の許可を必要とします。</p><div class="products"><div class="card"><h3>SureOS Capture</h3><p>キャプチャ、OCR、翻訳、要約、文字起こし。基本機能は無料、Proは任意のサブスクリプションです。</p></div><div class="card"><h3>SureOS Control</h3><p>ユーザーが設定したSureOSホストへ接続する無料コンパニオンです。</p></div><div class="card"><h3>SureOS Automate</h3><p>Mac App Sandbox内で、承認したワークフローを作成・実行します。</p></div><div class="card"><h3>SureOS Creator</h3><p>選択したメディアを解析し、ローカルで制作・書き出し計画を準備します。</p></div><div class="card"><h3>SureOS Agent</h3><p>Mac App Store外で別途配布する、高度なMac用ヘルパーです。</p></div></div>`,
    support: `<h1>SureOS サポート</h1><p>製品、課金、アクセシビリティ、プライバシーに関するお問い合わせは <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a> へ。アプリ名、バージョン、Appleプラットフォーム、問題の内容をお知らせください。パスワード、APIキー、機密情報は送信しないでください。</p><h2>Captureのサブスクリプション</h2><p>課金はAppleが処理します。App Storeのアカウント設定で管理・解約でき、Captureの設定から購入を復元できます。Controlは無料コンパニオンで、別途購入は不要です。</p><h2>Automate、Creator、Agent</h2><p>AutomateとCreatorは選択したコンテンツとワークフローのみを処理します。Agentは別途配布される高度なヘルパーです。公式SureOS配布元のみを利用し、要求されるmacOS権限を確認してください。</p><h2>アカウント削除</h2><p>Captureの「設定 → アカウント → アカウントを削除」を開くか、<a href="${href('/account-deletion', 'ja')}">削除ガイド</a>をご覧ください。</p>`,
    privacy: `<h1>プライバシーポリシー</h1><p>SureOSアプリは、ユーザーが選んだ機能の提供に必要なデータだけを処理します。個人データの販売、アプリ横断トラッキング、ターゲティング広告は行いません。</p><h2>SureOS Capture</h2><p>アカウントのメールアドレス、サブスクリプション権利、利用回数、AI処理のため明示的に送信した内容を処理する場合があります。カメラ、マイク、画面、クリップボード、選択ファイルは、ユーザーの操作とシステム権限の後にのみアクセスします。APIキーはmacOSキーチェーンに保存され、処理後のCaptureコンテンツはSureOS Cloudに保持されません。</p><h2>SureOS Control</h2><p>ペアリング先と認証情報を保護された端末ストレージに保存し、ユーザーが設定したSureOSホストだけに接続します。要求した操作のため、そのホストとコマンドや端末データを交換します。</p><h2>SureOS Automate / Creator</h2><p>Automateはワークフローをローカル保存し、ユーザーが開始してサンドボックスで許可された操作だけを実行します。Creatorは選択したメディアを読み、ローカル解析や書き出し計画を作成します。自動公開は行いません。</p><h2>SureOS Agent</h2><p>要求したローカル自動化のため、許可されたmacOS権限だけを使用します。高度なシステム連携がMac App Storeのサンドボックス制限に適さない場合があるため別途配布します。ファイルや操作履歴を秘密裏にアップロードしません。</p><h2>保存、外部提供者、選択肢</h2><p>選択した提供者またはSureOS Cloudへ、要求の実行に必要な内容だけを送ります。権限の取消、APIキーの削除、Controlのペアリング解除、ローカルデータ削除が可能です。アカウントと権利情報は利用中保持し、法令・不正防止上必要な場合を除き、アカウント削除時に削除します。</p>`,
    terms: `<h1>利用規約</h1><p>本規約はSureOSアプリ群に適用され、App Storeからのダウンロードには<a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Apple標準EULA</a>も適用されます。</p><h2>適正利用</h2><p>処理する内容、接続先、実行するワークフロー、付与する権限、第三者サービス規約の遵守はユーザーの責任です。違法な内容や利用権限のない内容を処理しないでください。</p><h2>製品と購入</h2><p>Captureは無料の基本機能と任意の自動更新Proサブスクリプションを提供します。Controlは対応SureOSサービスに含まれる無料コンパニオンです。AutomateとCreatorの現在または将来の購入条件は、確定前にApp Storeで表示されます。AgentはMac App Store外で別途ライセンス・配布されます。</p><h2>更新と解約</h2><p>App Storeの支払いはApple Accountに請求されます。自動更新は期間終了の24時間前までに解約しない限り継続します。管理・解約はApp Store設定から行い、返金はAppleのポリシーに従います。</p><h2>提供</h2><p>安全性、法令、技術、製品上の理由で機能を更新・終了する場合があります。法律上除外できない権利を除き、サービスの継続性を保証しません。</p>`,
    deletion: `<h1>SureOSアカウントの削除</h1><p>SureOS Captureの「設定 → アカウント → アカウントを削除」を選び、確認してください。認証済みの削除要求を送信し、サインアウトします。</p><p>アカウント、クラウド利用履歴、セッション、サブスクリプションとの関連付けを削除します。App Storeのサブスクリプションは解約されないため、Appleの設定で別途解約してください。</p><p>Control、Automate、Creator、Agentは現在、独立したSureOS Cloudアカウントを作成しません。ローカル情報はControlのペアリング解除、アプリデータ削除、またはアンインストールで消去できます。Captureにアクセスできない場合は、登録メールアドレスからサポートへ削除を依頼してください。</p>`,
  },
  ko: {
    home: `<h1>SureOS 앱</h1><p>Mac, iPhone, iPad를 위한 개인정보 보호 중심의 생산성 앱 제품군입니다. 민감한 작업은 사용자가 직접 시작하고 Apple이 표시하는 권한을 허용해야 합니다.</p><div class="products"><div class="card"><h3>SureOS Capture</h3><p>캡처, OCR, 번역, 요약, 음성 전사. 기본 기능은 무료이며 Pro 구독은 선택 사항입니다.</p></div><div class="card"><h3>SureOS Control</h3><p>사용자가 설정한 SureOS 호스트에 연결하는 무료 컴패니언입니다.</p></div><div class="card"><h3>SureOS Automate</h3><p>Mac App Sandbox 안에서 승인한 워크플로를 만들고 실행합니다.</p></div><div class="card"><h3>SureOS Creator</h3><p>선택한 미디어를 분석하고 로컬 제작 및 내보내기 계획을 준비합니다.</p></div><div class="card"><h3>SureOS Agent</h3><p>Mac App Store 외부에서 별도 배포되는 고급 Mac 도우미입니다.</p></div></div>`,
    support: `<h1>SureOS 지원</h1><p>제품, 결제, 접근성 또는 개인정보 관련 문의는 <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>으로 보내 주세요. 앱 이름, 버전, Apple 플랫폼과 문제 설명을 포함하되 비밀번호, API 키 또는 민감한 콘텐츠는 보내지 마세요.</p><h2>Capture 구독</h2><p>구독 결제는 Apple이 처리합니다. App Store 계정 설정에서 관리하거나 취소하고 Capture 설정에서 구매를 복원할 수 있습니다. Control은 무료 컴패니언이며 별도 구매가 필요 없습니다.</p><h2>Automate, Creator 및 Agent</h2><p>Automate와 Creator는 사용자가 선택한 콘텐츠와 워크플로만 처리합니다. Agent는 별도 배포되는 고급 도우미입니다. 공식 SureOS 출처에서만 설치하고 요청되는 macOS 권한을 확인하세요.</p><h2>계정 삭제</h2><p>Capture에서 설정 → 계정 → 계정 삭제를 열거나 <a href="${href('/account-deletion', 'ko')}">삭제 안내</a>를 확인하세요.</p>`,
    privacy: `<h1>개인정보 처리방침</h1><p>SureOS 앱은 사용자가 선택한 기능 제공에 필요한 데이터만 처리합니다. 개인정보를 판매하거나 앱 간 추적 또는 맞춤 광고에 사용하지 않습니다.</p><h2>SureOS Capture</h2><p>계정 이메일, 구독 권한, 사용 횟수와 AI 처리를 위해 명시적으로 제출한 콘텐츠를 처리할 수 있습니다. 카메라, 마이크, 화면, 클립보드와 선택한 파일은 사용자 동작과 시스템 권한 승인 후에만 접근합니다. API 키는 macOS 키체인에 저장되며 처리된 Capture 콘텐츠는 SureOS Cloud에 보관하지 않습니다.</p><h2>SureOS Control</h2><p>페어링 주소와 자격 증명을 보호된 기기 저장소에 저장하고 사용자가 설정한 SureOS 호스트에만 연결합니다. 요청한 작업을 위해 해당 호스트와 명령 및 기기 데이터를 교환합니다.</p><h2>SureOS Automate 및 Creator</h2><p>Automate는 워크플로를 로컬에 저장하고 사용자가 시작한 샌드박스 허용 작업만 수행합니다. Creator는 사용자가 선택한 미디어를 읽어 로컬 분석 또는 내보내기 계획을 준비하며 콘텐츠를 자동 게시하지 않습니다.</p><h2>SureOS Agent</h2><p>요청한 로컬 자동화를 위해 사용자가 허용한 macOS 권한만 사용합니다. 고급 시스템 통합이 Mac App Store 샌드박스 제한에 맞지 않을 수 있어 별도 배포하며 파일이나 활동을 몰래 업로드하지 않습니다.</p><h2>저장, 제공자 및 선택권</h2><p>요청 처리를 위해 선택한 제공자 또는 SureOS Cloud에 필요한 콘텐츠만 전송합니다. 권한 철회, API 키 제거, Control 페어링 해제 및 로컬 데이터 삭제가 가능합니다. 계정과 권한 기록은 계정 활성 기간에 보관하며 법률 및 부정 사용 방지 의무를 제외하고 계정 삭제 시 제거합니다.</p>`,
    terms: `<h1>이용 약관</h1><p>본 약관은 SureOS 앱 제품군에 적용되며 App Store 다운로드에는 <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Apple 표준 EULA</a>도 적용됩니다.</p><h2>책임 있는 사용</h2><p>처리하는 콘텐츠, 연결하는 호스트, 실행하는 워크플로, 부여하는 권한 및 제3자 제공자 약관 준수에 대한 책임은 사용자에게 있습니다. 불법 콘텐츠나 권한이 없는 콘텐츠를 처리하지 마세요.</p><h2>제품 및 구매</h2><p>Capture는 무료 기본 기능과 선택 가능한 자동 갱신 Pro 구독을 제공합니다. Control은 지원되는 SureOS 서비스에 포함된 무료 컴패니언입니다. Automate 또는 Creator의 현재 및 향후 구매 조건은 확정 전에 App Store에 표시됩니다. Agent는 Mac App Store 외부에서 별도 라이선스 및 배포됩니다.</p><h2>갱신 및 취소</h2><p>App Store 결제는 Apple Account에 청구됩니다. 자동 갱신 구독은 현재 기간 종료 최소 24시간 전에 취소하지 않으면 갱신됩니다. App Store 설정에서 관리 또는 취소하며 환불은 Apple 정책에 따릅니다.</p><h2>가용성</h2><p>보안, 법률, 기술 또는 제품상의 이유로 기능을 변경하거나 중단할 수 있습니다. 관련 법률상 배제할 수 없는 권리를 제외하고 서비스의 지속성을 보장하지 않습니다.</p>`,
    deletion: `<h1>SureOS 계정 삭제</h1><p>SureOS Capture → 설정 → 계정 → 계정 삭제를 열고 확인하세요. 인증된 삭제 요청을 전송한 뒤 로그아웃됩니다.</p><p>계정, 클라우드 사용 기록, 세션 및 구독과 계정의 연결이 삭제됩니다. App Store 구독은 취소되지 않으므로 Apple 구독 설정에서 별도로 취소하세요.</p><p>Control, Automate, Creator 및 Agent는 현재 별도의 SureOS Cloud 계정을 만들지 않습니다. Control 페어링을 해제하고 로컬 앱 데이터를 제거하거나 앱을 삭제해 로컬 정보를 지울 수 있습니다. Capture에 접근할 수 없다면 계정 이메일 주소로 지원팀에 삭제를 요청하세요.</p>`,
  },
  'zh-Hans': {
    home: `<h1>SureOS 应用</h1><p>面向 Mac、iPhone 和 iPad 的隐私友好型效率应用家族。敏感操作均需由你主动发起，并经过 Apple 显示的系统权限授权。</p><div class="products"><div class="card"><h3>SureOS Capture</h3><p>截图、OCR、翻译、摘要和转写。基础功能免费，可选 Pro 订阅。</p></div><div class="card"><h3>SureOS Control</h3><p>连接到你所配置 SureOS 主机的免费伴侣端。</p></div><div class="card"><h3>SureOS Automate</h3><p>在 Mac App Sandbox 内创建并运行你确认的工作流。</p></div><div class="card"><h3>SureOS Creator</h3><p>分析你选择的媒体，在本地准备创作与导出计划。</p></div><div class="card"><h3>SureOS Agent</h3><p>从 Mac App Store 之外单独分发的可选高级 Mac 助手。</p></div></div>`,
    support: `<h1>SureOS 支持</h1><p>如需产品、计费、无障碍或隐私支持，请发送邮件至 <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>。请注明应用名称、版本、Apple 平台和问题说明；请勿发送密码、API 密钥或敏感内容。</p><h2>Capture 订阅</h2><p>订阅由 Apple 计费。你可以在 App Store 账户设置中管理或取消，并在 Capture 设置中恢复购买。Control 是免费伴侣端，无需单独购买。</p><h2>Automate、Creator 与 Agent</h2><p>Automate 和 Creator 仅处理你选择的内容与工作流。Agent 是单独分发的高级助手；请只从 SureOS 官方来源安装，并检查所请求的 macOS 权限。</p><h2>账户删除</h2><p>Capture 用户可打开“设置 → 账户 → 删除账户”，或查看<a href="${href('/account-deletion', 'zh-Hans')}">删除指南</a>。</p>`,
    privacy: `<h1>隐私政策</h1><p>SureOS 应用仅处理提供你所选功能所需的数据。我们不出售个人数据、不用于跨应用追踪，也不投放定向广告。</p><h2>SureOS Capture</h2><p>我们可能处理账户邮箱、订阅权益、用量计数，以及你明确提交进行 AI 处理的内容。相机、麦克风、屏幕、剪贴板和所选文件，仅在你的操作及相应系统授权后访问。服务商 API 密钥保存在 macOS 钥匙串中；处理完成后，SureOS Cloud 不保留 Capture 内容。</p><h2>SureOS Control</h2><p>Control 将配对地址和凭据保存在受保护的设备存储中，并且只连接到你配置的 SureOS 主机。为执行你请求的操作，它会与该主机交换命令及设备数据。</p><h2>SureOS Automate 与 Creator</h2><p>Automate 在本地保存工作流，只执行由你发起且经沙盒授权的操作。Creator 读取你选择的媒体并在本地准备分析或导出计划，不会自动发布内容。</p><h2>SureOS Agent</h2><p>Agent 仅使用你授予的 macOS 权限来执行所请求的本地自动化。由于高级系统集成可能不符合 Mac App Store 沙盒限制，它采用单独分发；不会暗中上传文件或活动。</p><h2>存储、服务商与选择权</h2><p>内容只会发送给你选择的服务商或 SureOS Cloud，以完成你的请求。你可以撤销权限、移除服务商密钥、解除 Control 配对或删除本地应用数据。账户和权益记录在账户有效期间保留，账户删除时将予以删除，但法律和防欺诈义务另有要求的除外。</p>`,
    terms: `<h1>使用条款</h1><p>本条款适用于 SureOS 应用家族，并补充适用于 App Store 下载的 <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Apple 标准许可协议</a>。</p><h2>负责任使用</h2><p>你应对所处理的内容、所连接的主机、所运行的工作流、所授予的权限及第三方服务条款合规负责。请勿处理违法内容或无权使用的内容。</p><h2>产品与购买</h2><p>Capture 提供免费基础功能及可选的自动续订 Pro 订阅。Control 是包含在受支持 SureOS 服务中的免费伴侣端。Automate 或 Creator 当前及未来的购买条件均会在确认前由 App Store 展示。Agent 在 Mac App Store 之外单独授权和分发。</p><h2>续订与取消</h2><p>App Store 购买从 Apple 账户扣款。自动续订订阅除非在当期结束至少 24 小时前取消，否则会继续续订。你可在 App Store 账户设置中管理或取消，退款按 Apple 政策处理。</p><h2>可用性</h2><p>我们可能因安全、法律、技术或产品原因更新或停止功能。除适用法律不可排除的权利外，不对服务持续性作额外保证。</p>`,
    deletion: `<h1>删除 SureOS 账户</h1><p>打开 SureOS Capture → 设置 → 账户 → 删除账户并确认。应用会发送经过身份验证的删除请求并退出登录。</p><p>删除将移除账户、云端使用记录、会话以及订阅与账户的关联，但不会取消 App Store 订阅；请另行在 Apple 订阅设置中取消。</p><p>Control、Automate、Creator 和 Agent 目前不会创建独立的 SureOS Cloud 账户。解除 Control 配对，并删除本地应用数据或卸载应用，即可清除其本地信息。如无法访问 Capture，请使用账户邮箱联系支持并申请删除。</p>`,
  },
  'zh-Hant': {
    home: `<h1>SureOS 應用程式</h1><p>面向 Mac、iPhone 與 iPad 的隱私友善型生產力應用程式家族。敏感操作均需由你主動發起，並經過 Apple 顯示的系統權限授權。</p><div class="products"><div class="card"><h3>SureOS Capture</h3><p>截圖、OCR、翻譯、摘要與轉寫。基本功能免費，可選 Pro 訂閱。</p></div><div class="card"><h3>SureOS Control</h3><p>連接至你所設定 SureOS 主機的免費夥伴端。</p></div><div class="card"><h3>SureOS Automate</h3><p>在 Mac App Sandbox 內建立並執行你確認的工作流程。</p></div><div class="card"><h3>SureOS Creator</h3><p>分析你選擇的媒體，在本機準備創作與匯出計畫。</p></div><div class="card"><h3>SureOS Agent</h3><p>從 Mac App Store 以外單獨發佈的可選進階 Mac 助手。</p></div></div>`,
    support: `<h1>SureOS 支援</h1><p>如需產品、帳務、輔助使用或隱私支援，請寄信至 <a href="mailto:shuoinjp@gmail.com">shuoinjp@gmail.com</a>。請註明應用程式名稱、版本、Apple 平台與問題說明；請勿傳送密碼、API 金鑰或敏感內容。</p><h2>Capture 訂閱</h2><p>訂閱由 Apple 計費。你可在 App Store 帳號設定中管理或取消，並在 Capture 設定中回復購買。Control 是免費夥伴端，無需單獨購買。</p><h2>Automate、Creator 與 Agent</h2><p>Automate 和 Creator 僅處理你選擇的內容與工作流程。Agent 是單獨發佈的進階助手；請只從 SureOS 官方來源安裝，並檢查所要求的 macOS 權限。</p><h2>帳號刪除</h2><p>Capture 使用者可開啟「設定 → 帳號 → 刪除帳號」，或查看<a href="${href('/account-deletion', 'zh-Hant')}">刪除指南</a>。</p>`,
    privacy: `<h1>隱私權政策</h1><p>SureOS 應用程式僅處理提供你所選功能所需的資料。我們不出售個人資料、不用於跨應用程式追蹤，也不投放定向廣告。</p><h2>SureOS Capture</h2><p>我們可能處理帳號電子郵件、訂閱權益、用量計數，以及你明確提交進行 AI 處理的內容。相機、麥克風、螢幕、剪貼簿與所選檔案，僅在你的操作及相應系統授權後存取。服務商 API 金鑰儲存於 macOS 鑰匙圈；處理完成後，SureOS Cloud 不保留 Capture 內容。</p><h2>SureOS Control</h2><p>Control 將配對位址與憑證儲存在受保護的裝置儲存空間中，且只連接至你設定的 SureOS 主機。為執行你要求的操作，它會與該主機交換指令及裝置資料。</p><h2>SureOS Automate 與 Creator</h2><p>Automate 在本機儲存工作流程，只執行由你發起且經沙盒授權的操作。Creator 讀取你選擇的媒體並在本機準備分析或匯出計畫，不會自動發佈內容。</p><h2>SureOS Agent</h2><p>Agent 僅使用你授予的 macOS 權限執行所要求的本機自動化。由於進階系統整合可能不符合 Mac App Store 沙盒限制，因此採用單獨發佈；不會暗中上傳檔案或活動。</p><h2>儲存、服務商與選擇權</h2><p>內容只會傳送給你選擇的服務商或 SureOS Cloud，以完成你的要求。你可撤銷權限、移除服務商金鑰、解除 Control 配對或刪除本機應用程式資料。帳號與權益記錄在帳號有效期間保留，刪除帳號時將予以刪除，但法律與防詐義務另有要求者除外。</p>`,
    terms: `<h1>使用條款</h1><p>本條款適用於 SureOS 應用程式家族，並補充適用於 App Store 下載的 <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">Apple 標準授權協議</a>。</p><h2>負責任使用</h2><p>你應對所處理的內容、所連接的主機、所執行的工作流程、所授予的權限及第三方服務條款合規負責。請勿處理違法內容或無權使用的內容。</p><h2>產品與購買</h2><p>Capture 提供免費基本功能及可選的自動續訂 Pro 訂閱。Control 是包含於受支援 SureOS 服務中的免費夥伴端。Automate 或 Creator 目前及未來的購買條件均會在確認前由 App Store 顯示。Agent 在 Mac App Store 以外單獨授權與發佈。</p><h2>續訂與取消</h2><p>App Store 購買從 Apple 帳號扣款。自動續訂訂閱除非在當期結束至少 24 小時前取消，否則會繼續續訂。你可在 App Store 帳號設定中管理或取消，退款依 Apple 政策處理。</p><h2>可用性</h2><p>我們可能因安全、法律、技術或產品原因更新或停止功能。除適用法律不可排除的權利外，不對服務持續性作額外保證。</p>`,
    deletion: `<h1>刪除 SureOS 帳號</h1><p>開啟 SureOS Capture → 設定 → 帳號 → 刪除帳號並確認。應用程式會傳送經過身分驗證的刪除要求並登出。</p><p>刪除將移除帳號、雲端使用記錄、工作階段以及訂閱與帳號的關聯，但不會取消 App Store 訂閱；請另行在 Apple 訂閱設定中取消。</p><p>Control、Automate、Creator 與 Agent 目前不會建立獨立的 SureOS Cloud 帳號。解除 Control 配對，並刪除本機應用程式資料或解除安裝，即可清除其本機資訊。如無法存取 Capture，請使用帳號電子郵件聯絡支援並要求刪除。</p>`,
  },
};

export async function legalRoutes(app: FastifyInstance) {
  const register = (path: string, key: PageKey) => app.get(path, async (request, reply) => {
    const locale = localeFrom(request);
    return reply.type('text/html; charset=utf-8').send(page(pageNames[locale][key], content[locale][key], locale, path));
  });

  register('/', 'home');
  register('/support', 'support');
  register('/privacy', 'privacy');
  app.get('/privacy/henji-mada', async (request, reply) => {
    const locale = localeFrom(request);
    return reply.type('text/html; charset=utf-8').send(page('返事まだ？ Privacy Policy', henjiMadaPrivacy[locale], locale, '/privacy/henji-mada'));
  });
  register('/terms', 'terms');
  register('/account-deletion', 'deletion');
}
