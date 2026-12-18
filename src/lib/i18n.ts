export type Locale = 'tr' | 'ar' | 'en';

export interface Translations {
  appName: string;
  tagline: string;
  loginTitle: string;
  loginSubtitle: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  loginButton: string;
  googleLoginButton: string;
  authFallbackBadge: string;
  authFirebaseBadge: string;
  emptyTitle: string;
  emptySubtitle: string;
  promptPlaceholder: string;
  editModeHint: string;
  sendButton: string;
  sendingButton: string;
  voiceStart: string;
  voiceStop: string;
  voiceUnsupported: string;
  previewBadge: string;
  keepQuestion: string;
  updateQuestion: string;
  yesKeep: string;
  noDiscard: string;
  editSelectedBadge: string;
  clearSelection: string;
  deleteWidget: string;
  selectToImprove: string;
  memoryButton: string;
  memoryTitle: string;
  memoryEmpty: string;
  undoButton: string;
  restoreSnapshot: string;
  settingsButton: string;
  settingsTitle: string;
  apiKeyLabel: string;
  apiKeyHint: string;
  saveSettings: string;
  clearKey: string;
  logout: string;
  widgetsCount: string;
  costLabel: string;
  errorDismiss: string;
  samplePrompts: Array<{ label: string; prompt: string }>;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  tr: {
    appName: 'Lawha · لوحة',
    tagline: 'Niyetinle büyüyen AI-Native Tuval',
    loginTitle: 'Tuvaline Giriş Yap',
    loginSubtitle:
      'Her kullanıcı kendi izole tuvalini görür. İlk girişte tuvalin tamamen boştur — ne istersen yaz veya söyle.',
    usernameLabel: 'Kullanıcı Adı',
    usernamePlaceholder: 'ör. yahya veya ayse',
    loginButton: 'Tuvalimi Aç',
    googleLoginButton: 'Google ile Giriş Yap',
    authFallbackBadge: 'Yerel İzole Oturum (localStorage)',
    authFirebaseBadge: 'Firebase Auth + Firestore',
    emptyTitle: 'Bomboş bir tuvaldesin',
    emptySubtitle:
      'Alttaki çubuğa ne görmek istediğini yaz veya mikrofonla söyle. Yapay zekâ senin için bir kutu önerir, onaylarsan tuvale sabitlenir.',
    promptPlaceholder: 'Örn: "Final sınavıma geri sayım koy", "İstanbul hava durumu", "Mekke namaz vakitleri"...',
    editModeHint: 'Seçili kutuyu düzenle (örn: "ilerleme çubuğu ekle", "şehri Kahire yap" veya "sil")...',
    sendButton: 'Oluştur',
    sendingButton: 'Düşünüyor...',
    voiceStart: 'Sesli Giriş',
    voiceStop: 'Dinleniyor...',
    voiceUnsupported: 'Bu tarayıcı Web Speech sesli girişini desteklemiyor.',
    previewBadge: 'Önizleme',
    keepQuestion: 'Saklayayım mı?',
    updateQuestion: 'Bu iyileştirmeyi saklayayım mı?',
    yesKeep: 'Evet, Sakla',
    noDiscard: 'Hayır',
    editSelectedBadge: 'Düzenleniyor',
    clearSelection: 'Seçimi Kaldır',
    deleteWidget: 'Kutuyu Sil',
    selectToImprove: 'AI ile İyileştir',
    memoryButton: 'Tuval Hafızası',
    memoryTitle: 'Tuval Hafızası (Olay Günlüğü)',
    memoryEmpty: 'Henüz kaydedilmiş bir olay yok. İlk kutunu oluşturduğunda zaman çizelgesi burada oluşur.',
    undoButton: 'Son Adımı Geri Al',
    restoreSnapshot: 'Bu Ana Dön',
    settingsButton: 'Ayarlar',
    settingsTitle: 'API & Oturum Ayarları',
    apiKeyLabel: 'Kendi Gemini API Anahtarın (İsteğe Bağlı)',
    apiKeyHint:
      'Sunucu /api/intent proxy yapılandırılmamışsa (örn. statik GitHub Pages) anahtar yalnızca tarayıcının localStorage alanında saklanır.',
    saveSettings: 'Kaydet',
    clearKey: 'Anahtarı Sil',
    logout: 'Çıkış',
    widgetsCount: 'kutu',
    costLabel: 'Son sorgu',
    errorDismiss: 'Kapat',
    samplePrompts: [
      { label: 'Final Geri Sayım', prompt: 'Final sınavıma geri sayım koy (2027-01-15 saat 09:00)' },
      { label: 'Namaz Vakitleri', prompt: 'İstanbul ve Mekke için günlük namaz vakitleri ekle' },
      { label: 'Hava Durumu', prompt: 'İstanbul hava durumu nasıl?' },
      { label: 'Yapılacaklar', prompt: 'Bugünkü yapılacaklarım: Raporu bitir, testi çalıştır, video çek' },
      { label: 'Döviz Kuru', prompt: '100 USD karşılığı TRY, SAR ve EUR kurlarını göster' },
    ],
  },
  ar: {
    appName: 'لوحة · Lawha',
    tagline: 'مساحة عمل ذكية تتشكل مع احتياجك',
    loginTitle: 'تسجيل الدخول إلى لوحتك',
    loginSubtitle:
      'لكل مستخدم مساحته الخاصة. تبدأ اللوحة فارغة تماماً — اكتب أو تحدّث عمّا تريد رؤيته.',
    usernameLabel: 'اسم المستخدم',
    usernamePlaceholder: 'مثال: yahya أو sara',
    loginButton: 'افتح لوحتي',
    googleLoginButton: 'تسجيل الدخول عبر Google',
    authFallbackBadge: 'جلسة محلية معزولة (localStorage)',
    authFirebaseBadge: 'Firebase Auth + Firestore',
    emptyTitle: 'لوحتك فارغة تماماً',
    emptySubtitle:
      'اكتب طلبك في الشريط بالأسفل أو استخدم الميكروفون. سيقترح الذكاء الاصطناعي بطاقة للمعاينة قبل تثبيتها.',
    promptPlaceholder: 'مثال: "أضف أوقات الصلاة في مكة"، "طقس الرياض"، "عد تنازلي للاختبار النهائي"...',
    editModeHint: 'عدّل البطاقة المحددة (مثال: "أضف شريط تقدم"، "غيّر المدينة إلى القاهرة" أو "احذف")...',
    sendButton: 'إنشاء',
    sendingButton: 'جارٍ التحليل...',
    voiceStart: 'إدخال صوتي',
    voiceStop: 'يستمع...',
    voiceUnsupported: 'المتصفح لا يدعم الإدخال الصوتي Web Speech.',
    previewBadge: 'معاينة قبل التثبيت',
    keepQuestion: 'هل أحفظ هذه البطاقة؟',
    updateQuestion: 'هل أحفظ هذا التعديل؟',
    yesKeep: 'نعم، احفظها',
    noDiscard: 'لا، تجاهل',
    editSelectedBadge: 'قيد التعديل',
    clearSelection: 'إلغاء التحديد',
    deleteWidget: 'حذف البطاقة',
    selectToImprove: 'تحسين بالذكاء الاصطناعي',
    memoryButton: 'ذاكرة اللوحة',
    memoryTitle: 'ذاكرة اللوحة (سجل الأحداث)',
    memoryEmpty: 'لا توجد أحداث بعد. عند إضافة أول بطاقة سيظهر التسلسل الزمني هنا.',
    undoButton: 'تراجع عن آخر خطوة',
    restoreSnapshot: 'استعادة هذه الحالة',
    settingsButton: 'الإعدادات',
    settingsTitle: 'إعدادات الواجهة والمفتاح',
    apiKeyLabel: 'مفتاح Gemini API الخاص بك (اختياري)',
    apiKeyHint:
      'يُستخدم فقط عند عدم توفر الخادم الوسيط /api/intent ويُحفظ محلياً في localStorage دون إرساله لأي مستودع.',
    saveSettings: 'حفظ',
    clearKey: 'مسح المفتاح',
    logout: 'خروج',
    widgetsCount: 'بطاقات',
    costLabel: 'آخر استعلام',
    errorDismiss: 'إغلاق',
    samplePrompts: [
      { label: 'مواقيت الصلاة', prompt: 'أضف أوقات الصلاة في مكة المكرمة مع التاريخ الهجري' },
      { label: 'أسعار الصرف', prompt: 'سعر صرف 100 دولار مقابل الليرة التركية والريال والدرهم' },
      { label: 'ملاحظة سريعة', prompt: 'دوّن ملاحظة سريعة: اجتماع المشروع الساعة السادسة مساءً' },
      { label: 'طقس القاهرة', prompt: 'أظهر حالة الطقس في القاهرة مع التوقعات' },
      { label: 'مهام اليوم', prompt: 'قائمة مهام اليوم: مراجعة الكود، اختبار الأداء، رفع العرض' },
    ],
  },
  en: {
    appName: 'Lawha · لوحة',
    tagline: 'AI-Native Canvas Shaped by Your Intent',
    loginTitle: 'Sign In to Your Canvas',
    loginSubtitle:
      'Each user gets an isolated workspace. You start with a completely blank canvas — type or speak what you need.',
    usernameLabel: 'Username',
    usernamePlaceholder: 'e.g. yahya or alex',
    loginButton: 'Open My Canvas',
    googleLoginButton: 'Sign in with Google',
    authFallbackBadge: 'Isolated Local Session (localStorage)',
    authFirebaseBadge: 'Firebase Auth + Firestore',
    emptyTitle: 'Your canvas is completely empty',
    emptySubtitle:
      'Describe a widget below or use voice input. AI proposes a live preview card before pinning anything to your layout.',
    promptPlaceholder: 'e.g. "Countdown to final exam", "Istanbul weather", "Makkah prayer times"...',
    editModeHint: 'Improve selected widget (e.g. "add progress bar", "change city to Dubai", or "delete")...',
    sendButton: 'Create',
    sendingButton: 'Thinking...',
    voiceStart: 'Voice Input',
    voiceStop: 'Listening...',
    voiceUnsupported: 'Web Speech voice input is not supported in this browser.',
    previewBadge: 'Preview',
    keepQuestion: 'Should I keep this?',
    updateQuestion: 'Apply and keep this update?',
    yesKeep: 'Yes, Keep',
    noDiscard: 'No',
    editSelectedBadge: 'Editing',
    clearSelection: 'Clear Selection',
    deleteWidget: 'Delete Widget',
    selectToImprove: 'Improve with AI',
    memoryButton: 'Canvas Memory',
    memoryTitle: 'Canvas Memory (Event Timeline)',
    memoryEmpty: 'No recorded events yet. Your canvas evolution timeline will appear here.',
    undoButton: 'Undo Last Step',
    restoreSnapshot: 'Restore State',
    settingsButton: 'Settings',
    settingsTitle: 'API & Session Settings',
    apiKeyLabel: 'Your Own Gemini API Key (Optional)',
    apiKeyHint:
      'Stored only in browser localStorage if server /api/intent proxy is unavailable (e.g., static hosting).',
    saveSettings: 'Save',
    clearKey: 'Clear Key',
    logout: 'Sign Out',
    widgetsCount: 'widgets',
    costLabel: 'Last query',
    errorDismiss: 'Dismiss',
    samplePrompts: [
      { label: 'Exam Countdown', prompt: 'Countdown to final exam on 2027-01-15 at 09:00' },
      { label: 'Prayer Times', prompt: 'Daily prayer times for Makkah with Hijri date' },
      { label: 'MENA Clocks', prompt: 'World clock for Istanbul, Riyadh, and Dubai' },
      { label: 'Study Chart', prompt: 'Bar chart of weekly study hours: Mon 3, Tue 5, Wed 4, Thu 6' },
      { label: 'FX Rates', prompt: 'Convert 100 USD to TRY, SAR, and AED' },
    ],
  },
};

export function getDirection(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
