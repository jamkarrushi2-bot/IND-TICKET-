export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  region: 'India' | 'International';
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', region: 'International', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', region: 'India', dir: 'ltr' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', region: 'India', dir: 'ltr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', region: 'India', dir: 'ltr' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', region: 'India', dir: 'ltr' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'India', dir: 'ltr' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', region: 'India', dir: 'ltr' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', region: 'India', dir: 'ltr' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'India', dir: 'ltr' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'India', dir: 'ltr' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', region: 'India', dir: 'ltr' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', region: 'India', dir: 'rtl' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', region: 'India', dir: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', region: 'International', dir: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', region: 'International', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', region: 'International', dir: 'rtl' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', region: 'International', dir: 'ltr' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', region: 'International', dir: 'ltr' },
  { code: 'zh', name: 'Mandarin', nativeName: '中文', region: 'International', dir: 'ltr' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', region: 'International', dir: 'ltr' },
];

export interface TranslationBundle {
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  demoBanner: string;
  navExplore: string;
  navAccount: string;
  navAdmin: string;
  navApiGuide: string;
  signInBtn: string;
  searchPlaceholder: string;
  searchButton: string;
  allCategories: string;
  previewTicketBtn: string;
  installApp: string;
  myBookings: string;
  wallet: string;
  coupons: string;
  support: string;
  referrals: string;
  notifications: string;
  demoTicketWarning: string;
  categories: {
    bus: string;
    train: string;
    flight: string;
    movie: string;
    cricket: string;
    football: string;
    concert: string;
    event: string;
    waterpark: string;
    hotel: string;
    holiday: string;
  };
}

const EN_BUNDLE: TranslationBundle = {
  tagline: 'One Platform, Every Ticket',
  heroTitle: 'Travel, Sports, Cinema, and Stays in One Unified Desk',
  heroSubtitle: 'Search buses, trains, flights, stadium matches, concerts, water parks, hotels, and holiday packages across 20 Indian and global languages.',
  demoBanner: 'Demo Mode Active — Sample inventory shown. No fake tickets or payment receipts are issued until authorized booking and payment APIs are connected.',
  navExplore: 'Explore',
  navAccount: 'My Account',
  navAdmin: 'Super Admin',
  navApiGuide: 'API Setup',
  signInBtn: 'Sign In',
  searchPlaceholder: 'Search city, route, stadium, artist, or hotel...',
  searchButton: 'Search',
  allCategories: 'All Categories',
  previewTicketBtn: 'Create Demo Preview',
  installApp: 'Install App',
  myBookings: 'Booking History',
  wallet: 'Wallet',
  coupons: 'Coupons',
  support: 'Support',
  referrals: 'Referrals',
  notifications: 'Notifications',
  demoTicketWarning: 'DEMO PREVIEW ONLY — NOT A VALID BOARDING OR ENTRY TICKET',
  categories: {
    bus: 'Bus',
    train: 'Train',
    flight: 'Flight',
    movie: 'Movie',
    cricket: 'Cricket',
    football: 'Football',
    concert: 'Concerts',
    event: 'Events',
    waterpark: 'Water Parks',
    hotel: 'Hotels',
    holiday: 'Holiday Packages',
  },
};

const TRANSLATIONS: Record<string, Partial<TranslationBundle>> = {
  en: EN_BUNDLE,
  hi: {
    tagline: 'एक मंच, हर टिकट',
    heroTitle: 'यात्रा, खेल, सिनेमा और होटल — एक ही मंच पर',
    heroSubtitle: '20 भारतीय और अंतरराष्ट्रीय भाषाओं में बस, ट्रेन, फ्लाइट, क्रिकेट, कॉन्सर्ट, वॉटर पार्क, होटल और हॉलिडे पैकेज खोजें।',
    demoBanner: 'डेमो मोड सक्रिय — उदाहरण सूची प्रदर्शित है। अधिकृत बुकिंग और भुगतान API जुड़ने तक कोई नकली टिकट या रसीद जारी नहीं की जाती।',
    navExplore: 'खोजें',
    navAccount: 'मेरा खाता',
    navAdmin: 'सुपर एडमिन',
    navApiGuide: 'API सेटअप',
    signInBtn: 'लॉग इन',
    searchPlaceholder: 'शहर, मार्ग, स्टेडियम, कलाकार या होटल खोजें...',
    searchButton: 'खोजें',
    allCategories: 'सभी श्रेणियाँ',
    previewTicketBtn: 'डेमो पूर्वावलोकन बनाएं',
    installApp: 'ऐप इंस्टॉल करें',
    myBookings: 'बुकिंग इतिहास',
    wallet: 'वॉलेट',
    coupons: 'कूपन',
    support: 'सहायता',
    referrals: 'रेफरल',
    notifications: 'सूचनाएं',
    demoTicketWarning: 'केवल डेमो पूर्वावलोकन — यह मान्य यात्रा या प्रवेश टिकट नहीं है',
    categories: {
      bus: 'बस', train: 'ट्रेन', flight: 'फ्लाइट', movie: 'फ़िल्में', cricket: 'क्रिकेट',
      football: 'फ़ुटबॉल', concert: 'कॉन्सर्ट', event: 'कार्यक्रम', waterpark: 'वॉटर पार्क',
      hotel: 'होटल', holiday: 'हॉलिडे पैकेज',
    },
  },
  mr: {
    tagline: 'एक व्यासपीठ, प्रत्येक तिकीट',
    heroTitle: 'प्रवास, खेळ, चित्रपट आणि मुक्काम एकाच ठिकाणी',
    heroSubtitle: '२० भारतीय आणि जागतिक भाषांमध्ये बस, रेल्वे, विमान, क्रिकेट, कॉन्सर्ट, वॉटर पार्क, हॉटेल्स आणि सहल पॅकेजेस शोधा.',
    demoBanner: 'डेमो मोड सुरू — नमुना यादी दाखवली आहे. अधिकृत API जोडल्याशिवाय बनावट तिकीट किंवा पावती दिली जात नाही.',
    navExplore: 'शोधा',
    navAccount: 'माझे खाते',
    navAdmin: 'सुपर अ‍ॅडमिन',
    navApiGuide: 'API सेटअप',
    signInBtn: 'साइन इन',
    searchPlaceholder: 'शहर, मार्ग, स्टेडियम किंवा हॉटेल शोधा...',
    searchButton: 'शोधा',
    allCategories: 'सर्व श्रेणी',
    previewTicketBtn: 'डेमो प्रिव्ह्यू तयार करा',
    installApp: 'अ‍ॅप इंस्टॉल करा',
    myBookings: 'बुकिंग इतिहास',
    wallet: 'वॉलेट',
    coupons: 'कुपन्स',
    support: 'मदत',
    referrals: 'रेफरल',
    notifications: 'सूचना',
    categories: {
      bus: 'बस', train: 'रेल्वे', flight: 'विमान', movie: 'चित्रपट', cricket: 'क्रिकेट',
      football: 'फुटबॉल', concert: 'कॉन्सर्ट', event: 'कार्यक्रम', waterpark: 'वॉटर पार्क',
      hotel: 'हॉटेल', holiday: 'सुट्टी पॅकेज',
    },
  },
  ta: {
    tagline: 'ஒரே தளம், அனைத்து டிக்கெட்டுகளும்',
    heroTitle: 'பயணம், விளையாட்டு, சினிமா மற்றும் தங்கும் விடுதிகள் ஒரே இடத்தில்',
    heroSubtitle: 'பேருந்து, ரயில், விமானம், கிரிக்கெட், கச்சேரி, வாட்டர் பார்க் மற்றும் சுற்றுலா தொகுப்புகளை 20 மொழிகளில் தேடுங்கள்.',
    demoBanner: 'டெமோ பயன்முறை — அங்கீகரிக்கப்பட்ட API இணைக்கப்படும் வரை போலி டிக்கெட்டுகள் வழங்கப்படாது.',
    navExplore: 'தேடு',
    navAccount: 'என் கணக்கு',
    navAdmin: 'சூப்பர் அட்மின்',
    navApiGuide: 'API அமைப்பு',
    signInBtn: 'உள்நுழைக',
    searchPlaceholder: 'நகரம், வழித்தடம், மைதானம் அல்லது ஹோட்டல்...',
    searchButton: 'தேடு',
    allCategories: 'அனைத்து வகைகள்',
    previewTicketBtn: 'டெமோ முன்னோட்டம்',
    installApp: 'செயலியை நிறுவு',
    categories: {
      bus: 'பேருந்து', train: 'ரயில்', flight: 'விமானம்', movie: 'திரைப்படம்', cricket: 'கிரிக்கெட்',
      football: 'கால்பந்து', concert: 'இசை நிகழ்ச்சி', event: 'நிகழ்வுகள்', waterpark: 'நீர் பூங்கா',
      hotel: 'ஹோட்டல்கள்', holiday: 'சுற்றுலா',
    },
  },
  te: {
    tagline: 'ఒకే వేదిక, ప్రతి టికెట్',
    heroTitle: 'ప్రయాణం, క్రీడలు, సినిమాలు మరియు హోటళ్లు ఒకే చోట',
    navExplore: 'అన్వేషించండి',
    navAccount: 'నా ఖాతా',
    navAdmin: 'సూపర్ అడ్మిన్',
    signInBtn: 'సైన్ ఇన్',
    searchButton: 'వెతకండి',
    allCategories: 'అన్ని వర్గాలు',
    previewTicketBtn: 'డెమో ప్రివ్యూ సృష్టించండి',
    categories: {
      bus: 'బస్సు', train: 'రైలు', flight: 'విమానం', movie: 'సినిమా', cricket: 'క్రికెట్',
      football: 'ఫుట్‌బాల్', concert: 'కచేరీలు', event: 'ఈవెంట్లు', waterpark: 'వాటర్ పార్క్',
      hotel: 'హోటళ్లు', holiday: 'హాలిడే ప్యాకేజీలు',
    },
  },
  kn: {
    tagline: 'ಒಂದೇ ವೇದಿಕೆ, ಪ್ರತಿ ಟಿಕೆಟ್',
    heroTitle: 'ಪ್ರಯಾಣ, ಕ್ರೀಡೆ, ಸಿನಿಮಾ ಮತ್ತು ಹೋಟೆಲ್‌ಗಳು ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ',
    navExplore: 'ಅನ್ವೇಷಿಸಿ',
    navAccount: 'ನನ್ನ ಖಾತೆ',
    navAdmin: 'ಸೂಪರ್ ಅಡ್ಮಿನ್',
    signInBtn: 'ಸೈನ್ ಇನ್',
    searchButton: 'ಹುಡುಕಿ',
    allCategories: 'ಎಲ್ಲಾ ವರ್ಗಗಳು',
    categories: {
      bus: 'ಬಸ್', train: 'ರೈಲು', flight: 'ವಿಮಾನ', movie: 'ಸಿನಿಮಾ', cricket: 'ಕ್ರಿಕೆಟ್',
      football: 'ಫುಟ್‌ಬಾಲ್', concert: 'ಸಂಗೀತ ಕಚೇರಿ', event: 'ಕಾರ್ಯಕ್ರಮಗಳು', waterpark: 'ವಾಟರ್ ಪಾರ್ಕ್',
      hotel: 'ಹೋಟೆಲ್', holiday: 'ಪ್ರವಾಸ ಪ್ಯಾಕೇಜ್',
    },
  },
  ml: {
    tagline: 'ഒരു പ്ലാറ്റ്‌ഫോം, എല്ലാ ടിക്കറ്റുകളും',
    heroTitle: 'യാത്ര, കായികം, സിനിമ, ഹോട്ടലുകൾ ഒരിടത്ത്',
    navExplore: 'തിരയുക',
    navAccount: 'എന്റെ അക്കൗണ്ട്',
    navAdmin: 'സൂപ്പർ അഡ്മിൻ',
    signInBtn: 'സൈൻ ഇൻ',
    searchButton: 'തിരയുക',
    allCategories: 'എല്ലാ വിഭാഗങ്ങളും',
    categories: {
      bus: 'ബസ്', train: 'ട്രെയിൻ', flight: 'വിമാനം', movie: 'സിനിമ', cricket: 'ക്രിക്കറ്റ്',
      football: 'ഫുട്ബോൾ', concert: 'സംഗീതനിശ', event: 'പരിപാടികൾ', waterpark: 'വാട്ടർ പാർക്ക്',
      hotel: 'ഹോട്ടലുകൾ', holiday: 'യാത്രാ പാക്കേജുകൾ',
    },
  },
  bn: {
    tagline: 'এক প্ল্যাটফর্ম, প্রতিটি টিকিট',
    heroTitle: 'ভ্রমণ, খেলা, সিনেমা ও হোটেল একসাথে',
    navExplore: 'খুঁজুন',
    navAccount: 'আমার অ্যাকাউন্ট',
    navAdmin: 'সুপার অ্যাডমিন',
    signInBtn: 'সাইন ইন',
    searchButton: 'অনুসন্ধান',
    allCategories: 'সব বিভাগ',
    categories: {
      bus: 'বাস', train: 'ট্রেন', flight: 'ফ্লাইট', movie: 'সিনেমা', cricket: 'ক্রিকেট',
      football: 'ফুটবল', concert: 'কনসার্ট', event: 'ইভেন্ট', waterpark: 'ওয়াটার পার্ক',
      hotel: 'হোটেল', holiday: 'হলিডে প্যাকেজ',
    },
  },
  gu: {
    tagline: 'એક પ્લેટફોર્મ, દરેક ટિકિટ',
    heroTitle: 'મુસાફરી, રમતગમત, સિનેમા અને હોટેલ એક જ જગ્યાએ',
    navExplore: 'શોધો',
    navAccount: 'મારું ખાતું',
    navAdmin: 'સુપર એડમિન',
    signInBtn: 'સાઇન ઇન',
    searchButton: 'શોધો',
    allCategories: 'બધી શ્રેણીઓ',
    categories: {
      bus: 'બસ', train: 'ટ્રેન', flight: 'ફ્લાઇટ', movie: 'મૂવી', cricket: 'ક્રિકેટ',
      football: 'ફૂટબોલ', concert: 'કોન્સર્ટ', event: 'ઇવેન્ટ્સ', waterpark: 'વોટર પાર્ક',
      hotel: 'હોટેલ', holiday: 'હોલિડે પેકેજ',
    },
  },
  pa: {
    tagline: 'ਇੱਕ ਪਲੇਟਫਾਰਮ, ਹਰ ਟਿਕਟ',
    heroTitle: 'ਯਾਤਰਾ, ਖੇਡਾਂ, ਸਿਨੇਮਾ ਅਤੇ ਹੋਟਲ ਇੱਕ ਥਾਂ ਤੇ',
    navExplore: 'ਖੋਜੋ',
    navAccount: 'ਮੇਰਾ ਖਾਤਾ',
    navAdmin: 'ਸੁਪਰ ਐਡਮਿਨ',
    signInBtn: 'ਸਾਈਨ ਇਨ',
    searchButton: 'ਖੋਜੋ',
    allCategories: 'ਸਾਰੀਆਂ ਸ਼੍ਰੇਣੀਆਂ',
    categories: {
      bus: 'ਬੱਸ', train: 'ਰੇਲ', flight: 'ਫਲਾਈਟ', movie: 'ਫਿਲਮ', cricket: 'ਕ੍ਰਿਕਟ',
      football: 'ਫੁੱਟਬਾਲ', concert: 'ਕੰਸਰਟ', event: 'ਸਮਾਗਮ', waterpark: 'ਵਾਟਰ ਪਾਰਕ',
      hotel: 'ਹੋਟਲ', holiday: 'ਛੁੱਟੀਆਂ ਦੇ ਪੈਕੇਜ',
    },
  },
  or: {
    tagline: 'ଗୋଟିଏ ପ୍ଲାଟଫର୍ମ, ପ୍ରତି ଟିକେଟ୍',
    heroTitle: 'ଯାତ୍ରା, କ୍ରୀଡା, ସିନେମା ଏବଂ ହୋଟେଲ ଗୋଟିଏ ସ୍ଥାନରେ',
    navExplore: 'ଖୋଜନ୍ତୁ',
    navAccount: 'ମୋ ଆକାଉଣ୍ଟ',
    navAdmin: 'ସୁପର ଆଡମିନ୍',
    signInBtn: 'ସାଇନ୍ ଇନ୍',
    searchButton: 'ଖୋଜନ୍ତୁ',
    allCategories: 'ସବୁ ବର୍ଗ',
  },
  ur: {
    tagline: 'ایک پلیٹ فارم، ہر ٹکٹ',
    heroTitle: 'سفر، کھیل، سنیما اور ہوٹل ایک ہی جگہ',
    demoBanner: 'ڈیمو موڈ فعال — مجاز بکنگ API کے بغیر کوئی جعلی ٹکٹ یا رسید جاری نہیں کی جاتی۔',
    navExplore: 'تلاش کریں',
    navAccount: 'میرا اکاؤنٹ',
    navAdmin: 'سپر ایڈمن',
    signInBtn: 'سائن ان',
    searchButton: 'تلاش',
    allCategories: 'تمام اقسام',
  },
  as: {
    tagline: 'এটা মঞ্চ, প্ৰতিটো টিকট',
    heroTitle: 'ভ্ৰমণ, ক্ৰীড়া, চিনেমা আৰু হোটেল একেলগে',
    navExplore: 'বিচাৰক',
    navAccount: 'মোৰ একাউণ্ট',
    navAdmin: 'ছুপাৰ এডমিন',
    signInBtn: 'ছাইন ইন',
    searchButton: 'সন্ধান',
    allCategories: 'সকলো শ্ৰেণী',
  },
  es: {
    tagline: 'Una Plataforma, Cada Boleto',
    heroTitle: 'Viajes, Deportes, Cine y Estancias en un Solo Lugar',
    heroSubtitle: 'Busca autobuses, trenes, vuelos, partidos, conciertos, parques acuáticos, hoteles y paquetes vacacionales en 20 idiomas.',
    demoBanner: 'Modo Demo Activo — Inventario de referencia. No se emiten boletos ni recibos reales hasta conectar APIs autorizadas.',
    navExplore: 'Explorar',
    navAccount: 'Mi Cuenta',
    navAdmin: 'Súper Admin',
    navApiGuide: 'Configuración API',
    signInBtn: 'Iniciar Sesión',
    searchButton: 'Buscar',
    allCategories: 'Todas las Categorías',
    previewTicketBtn: 'Crear Vista Demo',
    installApp: 'Instalar App',
  },
  fr: {
    tagline: 'Une Plateforme, Chaque Billet',
    heroTitle: 'Voyages, Sports, Cinéma et Séjours sur un Seul Bureau',
    demoBanner: 'Mode Démo Actif — Aucun faux billet ni reçu émis sans API autorisée connectée.',
    navExplore: 'Explorer',
    navAccount: 'Mon Compte',
    navAdmin: 'Super Admin',
    navApiGuide: 'Config API',
    signInBtn: 'Connexion',
    searchButton: 'Rechercher',
    allCategories: 'Toutes Catégories',
    previewTicketBtn: 'Aperçu Démo',
    installApp: 'Installer',
  },
  ar: {
    tagline: 'منصة واحدة، لكل تذكرة',
    heroTitle: 'السفر والرياضة والسينما والفنادق في منصة واحدة',
    demoBanner: 'وضع العرض التجريبي نشط — لا يتم إصدار تذاكر أو إيصالات دفع وهمية حتى يتم ربط واجهات برمجة التطبيقات المعتمدة.',
    navExplore: 'استكشاف',
    navAccount: 'حسابي',
    navAdmin: 'المشرف العام',
    navApiGuide: 'إعداد API',
    signInBtn: 'تسجيل الدخول',
    searchButton: 'بحث',
    allCategories: 'جميع الفئات',
    previewTicketBtn: 'معاينة تجريبية',
    installApp: 'تثبيت التطبيق',
  },
  de: {
    tagline: 'Eine Plattform, Jedes Ticket',
    heroTitle: 'Reisen, Sport, Kino und Hotels an einem Ort',
    navExplore: 'Entdecken',
    navAccount: 'Mein Konto',
    navAdmin: 'Super Admin',
    signInBtn: 'Anmelden',
    searchButton: 'Suchen',
    allCategories: 'Alle Kategorien',
  },
  ja: {
    tagline: 'ひとつのプラットフォームで、すべてのチケットを',
    heroTitle: '旅行・スポーツ・映画・ホテルをひとつの窓口で',
    navExplore: '探す',
    navAccount: 'マイアカウント',
    navAdmin: '管理者',
    signInBtn: 'ログイン',
    searchButton: '検索',
    allCategories: 'すべてのカテゴリ',
  },
  zh: {
    tagline: '一个平台，畅订各类票务',
    heroTitle: '交通、体育赛事、电影与酒店一站式预订',
    navExplore: '探索',
    navAccount: '我的账户',
    navAdmin: '超级管理员',
    signInBtn: '登录',
    searchButton: '搜索',
    allCategories: '全部分类',
  },
  pt: {
    tagline: 'Uma Plataforma, Cada Ingresso',
    heroTitle: 'Viagens, Esportes, Cinema e Estadias em um Só Lugar',
    navExplore: 'Explorar',
    navAccount: 'Minha Conta',
    navAdmin: 'Super Admin',
    signInBtn: 'Entrar',
    searchButton: 'Buscar',
    allCategories: 'Todas Categorias',
  },
};

export function getTranslation(langCode: string): TranslationBundle {
  const override = TRANSLATIONS[langCode] || {};
  return {
    ...EN_BUNDLE,
    ...override,
    categories: {
      ...EN_BUNDLE.categories,
      ...(override.categories || {}),
    },
  };
}
