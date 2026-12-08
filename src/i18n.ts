export type Locale = "zh-CN" | "en" | "ja" | "ko";

export const SUPPORTED_LOCALES: { code: Locale; label: string }[] = [
  { code: "zh-CN", label: "中文" },
  { code: "en", label: "English" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
];

const STORAGE_KEY = "hosteditor.lang";

const translations = {
  "zh-CN": {
    appTitle: "host编辑器",
    langLabel: "界面语言",
    pathCopyTitle: "点击复制 hosts 文件路径",
    privChecking: "检查权限中...",
    privWritable: "已授权可写",
    privWritableTitle: "已拥有 hosts 文件写入权限",
    privReadonly: "只读模式 · 申请权限",
    privReadonlyTitle: "点击申请管理员/root权限",
    refresh: "刷新",
    refreshTitle: "重新读取 hosts 文件",
    addHost: "添加 Host",
    readonlyBannerText: "当前为只读模式，修改 hosts 需要管理员/root权限。",
    elevateNow: "立即申请权限",
    searchPlaceholder: "搜索 IP、域名或备注... (Ctrl+K)",
    searchClearTitle: "清空搜索",
    filterAriaLabel: "状态筛选",
    filterAll: "全部",
    filterEnabled: "已启用",
    filterDisabled: "已禁用",
    enableAll: "全部启用",
    enableAllTitle: "启用所有自定义 Host",
    disableAll: "全部禁用",
    disableAllTitle: "禁用所有自定义 Host",
    systemProtection: "系统/外部保护",
    systemProtectionTitle: "查看已自动屏蔽的系统默认配置及其他软件/手动配置",
    colStatus: "状态",
    colIp: "IP 地址",
    colDomain: "域名",
    colComment: "备注",
    colActions: "操作",
    emptyTitleNoEntries: "暂无 HostEditor 托管配置",
    emptyDescNoEntries: "系统自带及外部手动配置已受保护。点击右上角「添加 Host」将在专属标识区块中新增规则。",
    emptyTitleNoMatch: "没有匹配的 Host 规则",
    emptyDescNoMatch: "尝试调整搜索关键词或切换筛选条件。",
    emptyAddFirst: "+ 添加第一条 Host",
    systemDrawerTitle: "系统自带与外部/手动配置（只读保护）",
    systemDrawerDesc: " — HostEditor 仅维护专属标识区块，区块外的配置不会被修改或删除",
    collapse: "收起",
    systemDrawerEmpty: "未检测到系统自带或外部保护条目",
    tagExternal: "外部/手动",
    tagSystem: "系统自带",
    tagDisabledSuffix: "禁用",
    modalAddTitle: "添加 Host 配置",
    modalEditTitle: "编辑 Host 配置",
    modalCloseAria: "关闭",
    tabSingle: "表单添加",
    tabBatch: "多行批量解析",
    labelIp: "IP 地址",
    placeholderIp: "例如：10.20.21.220 或 ::1",
    labelDomain: "域名",
    placeholderDomain: "例如：iup11-dm.dev.iup",
    labelComment: "备注（可选）",
    placeholderComment: "例如：测试环境网关",
    cancel: "取消",
    save: "保存",
    labelBatch: "粘贴多行 Host 配置（自动解析 IP 与域名）",
    placeholderBatch:
      "10.20.21.220 iup11-dm.dev.iup\n10.20.21.221 api.dev.iup web.dev.iup # 支持单行多域名与备注\n# 192.168.1.100 disabled.dev.iup",
    previewTitle: "解析预览",
    previewWaiting: "等待输入...",
    importRules: "导入规则",
    importRulesCount: "导入 {count} 条规则",
    previewLine: "第 {line} 行: {raw}",
    previewInvalid: "格式无效",
    previewDuplicate: "域名重复",
    previewDisabled: "将导入为禁用",
    previewValid: "有效",
    previewSummaryValid: "有效 {count} 条",
    previewSummaryDup: "重复 {count} 条",
    previewSummaryInvalid: "无效 {count} 行",
    toggleDisableTitle: "点击禁用此规则",
    toggleEnableTitle: "点击启用此规则",
    toastEnabled: "已启用",
    toastDisabled: "已禁用",
    copyIpTitle: "点击复制 IP",
    copyDomainTitle: "点击复制域名",
    labelPath: "路径",
    labelIpShort: "IP",
    labelDomainShort: "域名",
    toastCopied: "已复制{label}: {text}",
    toastCopyFailed: "复制失败",
    dupBadge: "重复域名",
    dragSortTitle: "拖动排序",
    toastReordered: "已更新排序",
    editTitle: "编辑",
    confirmDelete: "确认删除",
    toastDeleted: "已删除",
    deleteTitle: "删除",
    toastRefreshed: "已刷新 hosts 文件",
    toastSaveFailed: "保存失败",
    toastElevationGranted: "已获取写入权限",
    toastAdminGranted: "已获取管理员权限",
    toastEnabledAll: "已启用所有托管配置",
    toastDisabledAll: "已禁用所有托管配置",
    toastUpdated: "已更新 Host 配置",
    toastAdded: "已添加 Host 配置",
    toastBatchSuccess: "批量导入成功",
    errInvalidIp: "IP 地址格式无效: {ip}",
    errInvalidDomain: "域名格式无效: {domain}",
    errNoValidBatch: "未解析到有效的 Host 配置",
    warnDupSingle: "已保存，但域名 {domain} 存在重复配置",
    warnDupBatch: "已导入，但发现重复域名: {domains}",
  },
  en: {
    appTitle: "Host Editor",
    langLabel: "Language",
    pathCopyTitle: "Click to copy hosts file path",
    privChecking: "Checking permissions...",
    privWritable: "Writable",
    privWritableTitle: "Write permission granted for hosts file",
    privReadonly: "Read-only · Elevate",
    privReadonlyTitle: "Click to request administrator/root privileges",
    refresh: "Refresh",
    refreshTitle: "Reload hosts file",
    addHost: "Add Host",
    readonlyBannerText: "Read-only mode. Administrator/root privileges are required to modify hosts.",
    elevateNow: "Grant Permission",
    searchPlaceholder: "Search IP, domain, or comment... (Ctrl+K)",
    searchClearTitle: "Clear search",
    filterAriaLabel: "Status filter",
    filterAll: "All",
    filterEnabled: "Enabled",
    filterDisabled: "Disabled",
    enableAll: "Enable All",
    enableAllTitle: "Enable all managed hosts",
    disableAll: "Disable All",
    disableAllTitle: "Disable all managed hosts",
    systemProtection: "System / External",
    systemProtectionTitle: "View protected system defaults and external/manual entries",
    colStatus: "Status",
    colIp: "IP Address",
    colDomain: "Domain",
    colComment: "Comment",
    colActions: "Actions",
    emptyTitleNoEntries: "No HostEditor Managed Entries",
    emptyDescNoEntries:
      'System defaults and external manual entries are protected. Click "Add Host" above to add a rule in the managed block.',
    emptyTitleNoMatch: "No Matching Host Rules",
    emptyDescNoMatch: "Try adjusting your search keywords or switching filters.",
    emptyAddFirst: "+ Add First Host",
    systemDrawerTitle: "System & External/Manual Entries (Read-Only)",
    systemDrawerDesc: " — HostEditor only modifies its managed block; entries outside remain untouched",
    collapse: "Collapse",
    systemDrawerEmpty: "No system or external protected entries detected",
    tagExternal: "External/Manual",
    tagSystem: "System",
    tagDisabledSuffix: "Disabled",
    modalAddTitle: "Add Host Entry",
    modalEditTitle: "Edit Host Entry",
    modalCloseAria: "Close",
    tabSingle: "Single Form",
    tabBatch: "Batch Parse",
    labelIp: "IP Address",
    placeholderIp: "e.g., 10.20.21.220 or ::1",
    labelDomain: "Domain",
    placeholderDomain: "e.g., iup11-dm.dev.iup",
    labelComment: "Comment (Optional)",
    placeholderComment: "e.g., Staging gateway",
    cancel: "Cancel",
    save: "Save",
    labelBatch: "Paste multi-line Host entries (auto-parses IP and domains)",
    placeholderBatch:
      "10.20.21.220 iup11-dm.dev.iup\n10.20.21.221 api.dev.iup web.dev.iup # Multiple domains & comment\n# 192.168.1.100 disabled.dev.iup",
    previewTitle: "Parse Preview",
    previewWaiting: "Waiting for input...",
    importRules: "Import Rules",
    importRulesCount: "Import {count} Rules",
    previewLine: "Line {line}: {raw}",
    previewInvalid: "Invalid",
    previewDuplicate: "Duplicate",
    previewDisabled: "Disabled",
    previewValid: "Valid",
    previewSummaryValid: "{count} valid",
    previewSummaryDup: "{count} duplicate",
    previewSummaryInvalid: "{count} invalid",
    toggleDisableTitle: "Click to disable this rule",
    toggleEnableTitle: "Click to enable this rule",
    toastEnabled: "Enabled",
    toastDisabled: "Disabled",
    copyIpTitle: "Click to copy IP",
    copyDomainTitle: "Click to copy domain",
    labelPath: "path",
    labelIpShort: "IP",
    labelDomainShort: "domain",
    toastCopied: "Copied {label}: {text}",
    toastCopyFailed: "Copy failed",
    dupBadge: "Duplicate",
    dragSortTitle: "Drag to reorder",
    toastReordered: "Order updated",
    editTitle: "Edit",
    confirmDelete: "Confirm",
    toastDeleted: "Deleted",
    deleteTitle: "Delete",
    toastRefreshed: "Hosts file refreshed",
    toastSaveFailed: "Save failed",
    toastElevationGranted: "Write permission granted",
    toastAdminGranted: "Administrator privileges granted",
    toastEnabledAll: "All managed entries enabled",
    toastDisabledAll: "All managed entries disabled",
    toastUpdated: "Host entry updated",
    toastAdded: "Host entry added",
    toastBatchSuccess: "Batch import succeeded",
    errInvalidIp: "Invalid IP address format: {ip}",
    errInvalidDomain: "Invalid domain format: {domain}",
    errNoValidBatch: "No valid host entries found",
    warnDupSingle: "Saved, but domain {domain} has duplicate entries",
    warnDupBatch: "Imported, but duplicate domains found: {domains}",
  },
  ja: {
    appTitle: "Host エディター",
    langLabel: "言語",
    pathCopyTitle: "クリックして hosts ファイルパスをコピー",
    privChecking: "権限を確認中...",
    privWritable: "書き込み可",
    privWritableTitle: "hosts ファイルへの書き込み権限があります",
    privReadonly: "読み取り専用 · 権限取得",
    privReadonlyTitle: "クリックして管理者/root権限を要求",
    refresh: "更新",
    refreshTitle: "hosts ファイルを再読み込み",
    addHost: "Host を追加",
    readonlyBannerText: "現在は読み取り専用モードです。hosts を編集するには管理者/root権限が必要です。",
    elevateNow: "権限を取得",
    searchPlaceholder: "IP・ドメイン・メモを検索... (Ctrl+K)",
    searchClearTitle: "検索をクリア",
    filterAriaLabel: "状態フィルター",
    filterAll: "すべて",
    filterEnabled: "有効",
    filterDisabled: "無効",
    enableAll: "すべて有効",
    enableAllTitle: "管理中のすべての Host を有効化",
    disableAll: "すべて無効",
    disableAllTitle: "管理中のすべての Host を無効化",
    systemProtection: "システム/外部保護",
    systemProtectionTitle: "保護されたシステム既定値および外部/手動設定を表示",
    colStatus: "状態",
    colIp: "IP アドレス",
    colDomain: "ドメイン",
    colComment: "メモ",
    colActions: "操作",
    emptyTitleNoEntries: "HostEditor 管理設定がありません",
    emptyDescNoEntries:
      "システム既定および外部の手動設定は保護されています。右上の「Host を追加」から管理ブロックにルールを追加できます。",
    emptyTitleNoMatch: "一致する Host ルールがありません",
    emptyDescNoMatch: "検索キーワードやフィルター条件を変更してみてください。",
    emptyAddFirst: "+ 最初の Host を追加",
    systemDrawerTitle: "システム既定・外部/手動設定（読み取り専用保護）",
    systemDrawerDesc: " — HostEditor は専用ブロックのみを管理し、ブロック外の設定は変更・削除されません",
    collapse: "閉じる",
    systemDrawerEmpty: "システムまたは外部の保護項目は検出されませんでした",
    tagExternal: "外部/手動",
    tagSystem: "システム",
    tagDisabledSuffix: "無効",
    modalAddTitle: "Host 設定を追加",
    modalEditTitle: "Host 設定を編集",
    modalCloseAria: "閉じる",
    tabSingle: "フォーム追加",
    tabBatch: "一括解析",
    labelIp: "IP アドレス",
    placeholderIp: "例: 10.20.21.220 または ::1",
    labelDomain: "ドメイン",
    placeholderDomain: "例: iup11-dm.dev.iup",
    labelComment: "メモ（任意）",
    placeholderComment: "例: テスト環境ゲートウェイ",
    cancel: "キャンセル",
    save: "保存",
    labelBatch: "複数行の Host 設定を貼り付け（IP とドメインを自動解析）",
    placeholderBatch:
      "10.20.21.220 iup11-dm.dev.iup\n10.20.21.221 api.dev.iup web.dev.iup # 複数ドメインとメモに対応\n# 192.168.1.100 disabled.dev.iup",
    previewTitle: "解析プレビュー",
    previewWaiting: "入力待ち...",
    importRules: "ルールをインポート",
    importRulesCount: "{count} 件のルールをインポート",
    previewLine: "{line} 行目: {raw}",
    previewInvalid: "形式エラー",
    previewDuplicate: "ドメイン重複",
    previewDisabled: "無効として追加",
    previewValid: "有効",
    previewSummaryValid: "有効 {count} 件",
    previewSummaryDup: "重複 {count} 件",
    previewSummaryInvalid: "無効 {count} 行",
    toggleDisableTitle: "クリックしてこのルールを無効化",
    toggleEnableTitle: "クリックしてこのルールを有効化",
    toastEnabled: "有効にしました",
    toastDisabled: "無効にしました",
    copyIpTitle: "クリックして IP をコピー",
    copyDomainTitle: "クリックしてドメインをコピー",
    labelPath: "パス",
    labelIpShort: "IP",
    labelDomainShort: "ドメイン",
    toastCopied: "{label}をコピーしました: {text}",
    toastCopyFailed: "コピーに失敗しました",
    dupBadge: "重複ドメイン",
    dragSortTitle: "ドラッグして並べ替え",
    toastReordered: "並び順を更新しました",
    editTitle: "編集",
    confirmDelete: "削除確認",
    toastDeleted: "削除しました",
    deleteTitle: "削除",
    toastRefreshed: "hosts ファイルを更新しました",
    toastSaveFailed: "保存に失敗しました",
    toastElevationGranted: "書き込み権限を取得しました",
    toastAdminGranted: "管理者権限を取得しました",
    toastEnabledAll: "すべての管理設定を有効にしました",
    toastDisabledAll: "すべての管理設定を無効にしました",
    toastUpdated: "Host 設定を更新しました",
    toastAdded: "Host 設定を追加しました",
    toastBatchSuccess: "一括インポートが完了しました",
    errInvalidIp: "IP アドレスの形式が無効です: {ip}",
    errInvalidDomain: "ドメインの形式が無効です: {domain}",
    errNoValidBatch: "有効な Host 設定が解析されませんでした",
    warnDupSingle: "保存しましたが、ドメイン {domain} に重複する設定があります",
    warnDupBatch: "インポートしましたが、重複するドメインが見つかりました: {domains}",
  },
  ko: {
    appTitle: "Host 편집기",
    langLabel: "언어",
    pathCopyTitle: "클릭하여 hosts 파일 경로 복사",
    privChecking: "권한 확인 중...",
    privWritable: "쓰기 가능",
    privWritableTitle: "hosts 파일 쓰기 권한이 있습니다",
    privReadonly: "읽기 전용 · 권한 요청",
    privReadonlyTitle: "클릭하여 관리자/root 권한 요청",
    refresh: "새로고침",
    refreshTitle: "hosts 파일 다시 읽기",
    addHost: "Host 추가",
    readonlyBannerText: "현재 읽기 전용 모드입니다. hosts를 수정하려면 관리자/root 권한이 필요합니다.",
    elevateNow: "권한 요청",
    searchPlaceholder: "IP, 도메인 또는 메모 검색... (Ctrl+K)",
    searchClearTitle: "검색 지우기",
    filterAriaLabel: "상태 필터",
    filterAll: "전체",
    filterEnabled: "활성",
    filterDisabled: "비활성",
    enableAll: "모두 활성",
    enableAllTitle: "관리 중인 모든 Host 활성화",
    disableAll: "모두 비활성",
    disableAllTitle: "관리 중인 모든 Host 비활성화",
    systemProtection: "시스템/외부 보호",
    systemProtectionTitle: "보호된 시스템 기본값 및 외부/수동 항목 보기",
    colStatus: "상태",
    colIp: "IP 주소",
    colDomain: "도메인",
    colComment: "메모",
    colActions: "작업",
    emptyTitleNoEntries: "HostEditor 관리 항목이 없습니다",
    emptyDescNoEntries:
      "시스템 기본값 및 외부 수동 항목은 보호됩니다. 오른쪽 상단의 「Host 추가」를 클릭하여 전용 블록에 규칙을 추가하세요.",
    emptyTitleNoMatch: "일치하는 Host 규칙이 없습니다",
    emptyDescNoMatch: "검색어를 조정하거나 필터 조건을 변경해 보세요.",
    emptyAddFirst: "+ 첫 번째 Host 추가",
    systemDrawerTitle: "시스템 및 외부/수동 설정 (읽기 전용 보호)",
    systemDrawerDesc: " — HostEditor는 전용 블록만 관리하며 블록 외부의 설정은 수정되거나 삭제되지 않습니다",
    collapse: "접기",
    systemDrawerEmpty: "시스템 또는 외부 보호 항목이 감지되지 않았습니다",
    tagExternal: "외부/수동",
    tagSystem: "시스템",
    tagDisabledSuffix: "비활성",
    modalAddTitle: "Host 설정 추가",
    modalEditTitle: "Host 설정 편집",
    modalCloseAria: "닫기",
    tabSingle: "단일 추가",
    tabBatch: "일괄 파싱",
    labelIp: "IP 주소",
    placeholderIp: "예: 10.20.21.220 또는 ::1",
    labelDomain: "도메인",
    placeholderDomain: "예: iup11-dm.dev.iup",
    labelComment: "메모 (선택)",
    placeholderComment: "예: 테스트 환경 게이트웨이",
    cancel: "취소",
    save: "저장",
    labelBatch: "여러 줄의 Host 설정 붙여넣기 (IP 및 도메인 자동 파싱)",
    placeholderBatch:
      "10.20.21.220 iup11-dm.dev.iup\n10.20.21.221 api.dev.iup web.dev.iup # 다중 도메인 및 메모 지원\n# 192.168.1.100 disabled.dev.iup",
    previewTitle: "파싱 미리보기",
    previewWaiting: "입력 대기 중...",
    importRules: "규칙 가져오기",
    importRulesCount: "{count}개 규칙 가져오기",
    previewLine: "{line}행: {raw}",
    previewInvalid: "형식 오류",
    previewDuplicate: "도메인 중복",
    previewDisabled: "비활성으로 추가",
    previewValid: "유효",
    previewSummaryValid: "유효 {count}개",
    previewSummaryDup: "중복 {count}개",
    previewSummaryInvalid: "무효 {count}행",
    toggleDisableTitle: "클릭하여 이 규칙 비활성화",
    toggleEnableTitle: "클릭하여 이 규칙 활성화",
    toastEnabled: "활성화됨",
    toastDisabled: "비활성화됨",
    copyIpTitle: "클릭하여 IP 복사",
    copyDomainTitle: "클릭하여 도메인 복사",
    labelPath: "경로",
    labelIpShort: "IP",
    labelDomainShort: "도메인",
    toastCopied: "{label} 복사됨: {text}",
    toastCopyFailed: "복사 실패",
    dupBadge: "중복 도메인",
    dragSortTitle: "드래그하여 순서 변경",
    toastReordered: "순서를 업데이트했습니다",
    editTitle: "편집",
    confirmDelete: "삭제 확인",
    toastDeleted: "삭제됨",
    deleteTitle: "삭제",
    toastRefreshed: "hosts 파일을 새로고침했습니다",
    toastSaveFailed: "저장 실패",
    toastElevationGranted: "쓰기 권한을 획득했습니다",
    toastAdminGranted: "관리자 권한을 획득했습니다",
    toastEnabledAll: "모든 관리 항목을 활성화했습니다",
    toastDisabledAll: "모든 관리 항목을 비활성화했습니다",
    toastUpdated: "Host 설정을 업데이트했습니다",
    toastAdded: "Host 설정을 추가했습니다",
    toastBatchSuccess: "일괄 가져오기 성공",
    errInvalidIp: "잘못된 IP 주소 형식: {ip}",
    errInvalidDomain: "잘못된 도메인 형식: {domain}",
    errNoValidBatch: "유효한 Host 설정을 찾을 수 없습니다",
    warnDupSingle: "저장되었지만 도메인 {domain}에 중복된 설정이 있습니다",
    warnDupBatch: "가져왔지만 중복된 도메인이 발견되었습니다: {domains}",
  },
} as const;

export type TranslationKey = keyof (typeof translations)["zh-CN"];

function isLocale(value: string | null): value is Locale {
  return value === "zh-CN" || value === "en" || value === "ja" || value === "ko";
}

function detectInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Ignore storage errors in restricted environments.
  }
  const nav = (navigator.language || "zh-CN").toLowerCase();
  if (nav.startsWith("zh")) return "zh-CN";
  if (nav.startsWith("ja")) return "ja";
  if (nav.startsWith("ko")) return "ko";
  return "en";
}

let currentLocale: Locale = detectInitialLocale();

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(locale: Locale): void {
  currentLocale = locale;
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors.
  }
  applyStaticTranslations();
}

export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  let text: string = translations[currentLocale][key] ?? translations["zh-CN"][key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

export function applyStaticTranslations(): void {
  document.documentElement.lang = currentLocale;
  document.title = t("appTitle");

  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n as TranslationKey | undefined;
    if (key) el.textContent = t(key);
  });

  document.querySelectorAll<HTMLElement>("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder as TranslationKey | undefined;
    if (key && ("placeholder" in el)) {
      (el as HTMLInputElement | HTMLTextAreaElement).placeholder = t(key);
    }
  });

  document.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => {
    const key = el.dataset.i18nTitle as TranslationKey | undefined;
    if (key) el.title = t(key);
  });

  document.querySelectorAll<HTMLElement>("[data-i18n-aria-label]").forEach((el) => {
    const key = el.dataset.i18nAriaLabel as TranslationKey | undefined;
    if (key) el.setAttribute("aria-label", t(key));
  });
}

export function localizeBackendError(message: string): string {
  const ipMatch = message.match(/^IP 地址格式无效:\s*(.+)$/);
  if (ipMatch?.[1]) return t("errInvalidIp", { ip: ipMatch[1] });

  const domMatch = message.match(/^域名格式无效:\s*(.+)$/);
  if (domMatch?.[1]) return t("errInvalidDomain", { domain: domMatch[1] });

  if (message === "未解析到有效的 Host 配置") {
    return t("errNoValidBatch");
  }

  return message;
}
