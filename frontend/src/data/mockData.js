export const categories = [
  { id: 'hakatonlar', name: 'Hakatonlar' },
  { id: 'startup', name: 'Startap layihələri' },
  { id: 'research', name: 'Elmi tədqiqatlar' },
  { id: 'competitions', name: 'Müsabiqələr' },
  { id: 'volunteering', name: 'Könüllülük' },
  { id: 'internships', name: 'Təcrübə proqramları' },
  { id: 'engineering', name: 'Mühəndislik və texniki bacarıqlar' },
  { id: 'education', name: 'Təhsil və pedaqogika' },
  { id: 'workshops', name: 'Təlimlər və workshoplar' },
  { id: 'clubs', name: 'Tələbə klubları' },
  { id: 'conferences', name: 'Konfranslar' },
  { id: 'scholarships', name: 'Təqaüd proqramları' },
  { id: 'international', name: 'Beynəlxalq proqramlar' },
  { id: 'sports', name: 'İdman tədbirləri' },
  { id: 'culture', name: 'Mədəniyyət tədbirləri' },
]

export const skillCategories = [
  { id: 'dizayn', name: 'Dizayn' },
  { id: 'ms-office', name: 'MS Office' },
  { id: 'tercume', name: 'Tərcümə' },
  { id: 'proqramlasdirma', name: 'Proqramlaşdırma' },
  { id: 'ders-repetitorluq', name: 'Dərs / Repetitorluq' },
]

export const eventCategories = [
  { id: 'hakaton', name: 'Hakaton' },
  { id: 'seminar', name: 'Seminar' },
  { id: 'workshop', name: 'Vörkşop' },
  { id: 'telim', name: 'Təlim' },
  { id: 'musabiqe', name: 'Müsabiqə' },
  { id: 'konfrans', name: 'Konfrans' },
  { id: 'networking', name: 'Şəbəkələşmə (Networking)' },
  { id: 'karyera-gunu', name: 'Karyera günü' },
]

export const SKILL_CATEGORY_IDS = [
  'startup',
  'research',
  'internships',
  'engineering',
  'education',
  'scholarships',
  'international',
]

export const EVENT_CATEGORY_IDS = eventCategories.map((c) => c.id)

export const projectCategories = categories.filter((c) =>
  SKILL_CATEGORY_IDS.includes(c.id)
)

// Separated strictly from eventCategories so skill/project filters never mix with event types
export const allSkillFilterCategories = [
  ...skillCategories,
  ...projectCategories,
]

export const mockData = [
  {
    id: 1,
    title: 'Hakaton "Smart Campus 2027"',
    categoryId: 'hakatonlar',
    description:
      'Universitet kampusunun rəqəmsallaşdırılması mövzusunda keçiriləcək 48 saatlıq hakatona qoşulmaq üçün komandamıza 1 frontend/backend proqramçı və 1 UI/UX dizayner axtarırıq. Prototip hazırlama təcrübəsi üstünlükdür.',
    requiredSkills: ['Python', 'UI/UX', 'Komanda işi'],
    buttonText: 'Layihəyə qoşul',
  },
  {
    id: 2,
    title: '"EcoTrack" — Tullantıların ağıllı çeşidlənməsi startapı',
    categoryId: 'startup',
    description:
      'Süni intellekt dəstəkli təkrar emal məntəqələri xəritəsi və bonus sistemi üzərində işləyirik. Biznes planın hazırlanması və investor təqdimatları üçün maliyyə və marketinq bilikləri olan tələbə axtarılır.',
    requiredSkills: ['Marketinq', 'Maliyyə', 'Təqdimat'],
    buttonText: 'Müraciət et',
  },
  {
    id: 3,
    title: 'Süni intellektin təhsildə tətbiqi üzrə elmi məqalə',
    categoryId: 'research',
    description:
      'Ali məktəb tələbələrinin fərdi öyrənmə trayektoriyalarının analizi mövzusunda beynəlxalq konfrans üçün birgə elmi məqalə hazırlayırıq. Statistik təhlil və akademik yazı bacarığı olan 2 tədqiqatçı tələbə dəvət olunur.',
    requiredSkills: ['Elmi araşdırma', 'Statistika', 'Akademik yazı'],
    buttonText: 'Komandaya qoşul',
  },
  {
    id: 4,
    title: '"Enactus" Sosial Sahibkarlıq Müsabiqəsi',
    categoryId: 'competitions',
    description:
      'Regionlarda qadınların məşğulluğunu artırmağa yönəlmiş sosial layihəmizlə milli müsabiqədə iştirak edəcəyik. Layihənin idarə olunması və sosial media tanıtımı üçün aktiv komanda üzvləri axtarırıq.',
    requiredSkills: ['Layihələrin idarə olunması', 'SMM', 'Liderlik'],
    buttonText: 'Layihəyə qoşul',
  },
  {
    id: 5,
    title: 'Gənclər Forumu 2027 — Təşkilati Könüllülər',
    categoryId: 'volunteering',
    description:
      'Universitetlərarası Gənclər Forumunun təşkilində qonaqların qarşılanması, qeydiyyat və koordinasiya işlərində dəstək olacaq məsuliyyətli və ünsiyyətcil tələbələr axtarılır. Sonda rəsmi sertifikat təqdim olunacaq.',
    requiredSkills: ['Kommunikasiya', 'Komanda işi', 'İngilis dili'],
    buttonText: 'İştirak et',
  },
  {
    id: 6,
    title: 'Data Analitika üzrə Ödənişsiz Yay Təcrübəsi',
    categoryId: 'internships',
    description:
      'Real biznes dataları üzərində işləmək və SQL, Python kitabxanaları ilə hesabatlar hazırlamaq istəyən 3-cü və 4-cü kurs tələbələri üçün 2 aylıq praktiki təcrübə proqramı elan olunur.',
    requiredSkills: ['Data analitika', 'Python', 'Məlumatların təhlili'],
    buttonText: 'Müraciət et',
  },
  {
    id: 7,
    title: '"AgroBot" — Avtonom Suvarma Robotu',
    categoryId: 'engineering',
    description:
      'Torpağın rütubətini ölçərək avtomatik suvarma aparan mikrocontroller əsaslı robot modeli qururuq. Arduino/ESP32 və 3D modelləşdirmə sahəsində anlayışı olan tələbələri komandamıza gözləyirik.',
    requiredSkills: ['Robototexnika', 'Elektronika', '3D modelləşdirmə'],
    buttonText: 'Komandaya qoşul',
  },
  {
    id: 8,
    title: 'Xüsusi qayğıya ehtiyacı olan şagirdlər üçün interaktiv dərs vəsaitləri',
    categoryId: 'education',
    description:
      'İbtidai sinif şagirdləri üçün vizual və oyun əsaslı riyaziyyat tapşırıqları hazırlayırıq. Pedaqoji yanaşması güclü olan tələbələr və qrafik dizaynerlərlə əməkdaşlıq etmək istəyirik.',
    requiredSkills: ['Təhsil və pedaqogika', 'Qrafik dizayn', 'Kontent yaratmaq'],
    buttonText: 'Layihəyə qoşul',
  },
  {
    id: 9,
    title: '"UI/UX Dizaynın Əsasları və Figma" Praktiki Workshop',
    categoryId: 'workshops',
    description:
      'Sıfırdan mobil tətbiq interfeysi qurmağı öyrənmək istəyən tələbələr üçün 3 günlük praktiki təlim keçiriləcək. İştirakçılar sonda öz ilk portfolio işlərini hazırlayacaqlar.',
    requiredSkills: ['UI/UX', 'Veb-dizayn'],
    buttonText: 'İştirak et',
  },
  {
    id: 10,
    title: '"Debat və Natiqlik Klubu"na yeni üzvlərin qəbulu',
    categoryId: 'clubs',
    description:
      'Tənqidi düşüncə, arqumentasiya və auditoriya qarşısında sərbəst çıxış bacarıqlarını inkişaf etdirmək istəyən bütün fakültə tələbələri klubumuzun həftəlik görüşlərinə qoşula bilərlər.',
    requiredSkills: ['Təqdimat', 'Kommunikasiya', 'Problem həlli'],
    buttonText: 'Komandaya qoşul',
  },
  {
    id: 11,
    title: '"Gələcəyin Texnologiyaları" Tələbə Elmi Konfransı',
    categoryId: 'conferences',
    description:
      'Konfransın media işıqlandırılması, spikerlərlə əlaqə və video çəkilişlərin montajı üçün yaradıcı tələbələrdən ibarət media komandası formalaşdırılır.',
    requiredSkills: ['Video montaj', 'Fotoqrafiya', 'İctimaiyyətlə əlaqələr'],
    buttonText: 'Müraciət et',
  },
  {
    id: 12,
    title: 'Erasmus+ və Beynəlxalq Təqaüdlərə Birgə Hazırlıq Qrupu',
    categoryId: 'scholarships',
    description:
      'Xaricdə təhsil və mübadilə proqramlarına sənəd hazırlayan tələbələr üçün motivasiya məktubu (Motivation Letter) və müsahibə hazırlığı üzrə həmyaşıd dəstək qrupu yaradılır.',
    requiredSkills: ['İngilis dili', 'Akademik yazı', 'Tərcümə'],
    buttonText: 'Komandaya qoşul',
  },
  {
    id: 13,
    title: '"CyberShield" CTF (Capture The Flag) Komandası',
    categoryId: 'international',
    description:
      'Beynəlxalq onlayn kibertəhlükəsizlik yarışlarında universitetimizi təmsil etmək üçün şəbəkə təhlükəsizliyi və kriptoqrafiya ilə maraqlanan tələbələr axtarılır.',
    requiredSkills: ['Kibertəhlükəsizlik', 'Proqramlaşdırma', 'Problem həlli'],
    buttonText: 'Layihəyə qoşul',
  },
  {
    id: 14,
    title: 'Fakültələrarası Şahmat və Stolüstü Tennis Turniri',
    categoryId: 'sports',
    description:
      'Tələbələr arasında sağlam rəqabət və ünsiyyəti gücləndirmək məqsədilə keçiriləcək turnirə fərdi və fakültə komandası şəklində qeydiyyat açıqdır.',
    requiredSkills: ['Komanda işi', 'Problem həlli'],
    buttonText: 'İştirak et',
  },
  {
    id: 15,
    title: '"Bahar İncəsənət və Musiqi Axşamı"',
    categoryId: 'culture',
    description:
      'Universitet tələbələrinin rəsm əsərləri, əl işləri və musiqi nömrələrindən ibarət yaradıcılıq sərgisi təşkil olunur. Öz istedadını nümayiş etdirmək istəyən tələbələr müraciət edə bilər.',
    requiredSkills: ['Fotoqrafiya', 'Animasiya', 'Təqdimat'],
    buttonText: 'Müraciət et',
  },
]

export const skillAds = [
  {
    id: 'skill-001',
    title: 'Tələbə layihəsi üçün UI/UX dizayner axtarılır',
    categoryId: 'dizayn',
    description:
      'Universitet tələbələri üçün tədbir və layihə elanlarını birləşdirən mobil platformanın prototipi hazırlanır. Figma-da istifadəçi axınları, wireframe və yüksək dəqiqlikli ekranlar hazırlamağa kömək edəcək tələbə axtarılır.',
    requiredSkills: ['Figma', 'UI/UX dizayn', 'Wireframing', 'Komanda işi'],
    workFormat: 'Hibrid',
    location: 'Xankəndi',
    commitment: 'Həftədə 5-6 saat',
    buttonText: 'Müraciət et',
    status: 'active',
  },
  {
    id: 'skill-002',
    title: 'Təqdimat və hesabatların hazırlanması üçün MS Office bilən tələbə',
    categoryId: 'ms-office',
    description:
      'Tələbə elmi klubunun fəaliyyəti üzrə aylıq hesabat və təqdimatların hazırlanmasına dəstək lazımdır. PowerPoint slaydlarının tərtibatı, Excel cədvəllərinin formatlanması və Word sənədlərinin redaktəsi əsas işlərdir.',
    requiredSkills: [
      'Microsoft Word',
      'Microsoft Excel',
      'Microsoft PowerPoint',
      'Diqqətlilik',
    ],
    workFormat: 'Əyani',
    location: 'Qarabağ Universiteti, Xankəndi',
    commitment: 'Həftədə 4 saat',
    buttonText: 'Müraciət et',
    status: 'active',
  },
  {
    id: 'skill-003',
    title: 'Azərbaycan–İngilis dili üzrə tərcüməçi tələb olunur',
    categoryId: 'tercume',
    description:
      'Tələbə konfransının elanları, qısa məlumat vərəqləri və iştirakçı təlimatlarının Azərbaycan dilindən ingilis dilinə tərcüməsinə kömək edəcək tələbə axtarılır. Mətnlərin mənasını qorumaq və terminologiyada ardıcıllıq vacibdir.',
    requiredSkills: ['İngilis dili', 'Azərbaycan dili', 'Yazılı tərcümə', 'Redaktə'],
    workFormat: 'Onlayn',
    location: 'Onlayn',
    commitment: 'Tapşırıq əsasında, həftədə 3-5 saat',
    buttonText: 'Müraciət et',
    status: 'active',
  },
  {
    id: 'skill-004',
    title: 'FİFSSPACE prototipi üçün frontend proqramçı',
    categoryId: 'proqramlasdirma',
    description:
      'Tələbə komandası elanların siyahısı, kateqoriya filtrləri və tədbir kartları üzərində işləyir. React və JavaScript bilən, mövcud komponentləri təkmilləşdirmək istəyən tələbə komandaya dəvət olunur.',
    requiredSkills: ['JavaScript', 'React', 'HTML', 'CSS', 'Git'],
    workFormat: 'Hibrid',
    location: 'Qarabağ Universiteti, Xankəndi',
    commitment: 'Həftədə 6-8 saat',
    buttonText: 'Komandaya qoşul',
    status: 'active',
  },
  {
    id: 'skill-005',
    title: 'Riyaziyyat fənni üzrə həmyaşıd repetitor',
    categoryId: 'ders-repetitorluq',
    description:
      'Birinci kurs tələbələrinə məktəb riyaziyyatı və ali riyaziyyata giriş mövzularında həftəlik dəstək sessiyaları təşkil ediləcək. Mövzuları sadə izah edə bilən və məsuliyyətli tələbə-repetitor axtarılır.',
    requiredSkills: ['Riyaziyyat', 'İzah etmə bacarığı', 'Ünsiyyət', 'Planlaşdırma'],
    workFormat: 'Əyani',
    location: 'Qarabağ Universiteti, Xankəndi',
    commitment: 'Həftədə 2 sessiya',
    buttonText: 'Müraciət et',
    status: 'active',
  },
  {
    id: 'skill-006',
    title: 'Tələbə elmi jurnalına qrafik dizayn dəstəyi',
    categoryId: 'dizayn',
    description:
      'Elmi klubun elektron bülleteni üçün üz qabığı, infoqrafika və sosial media vizualları hazırlanmalıdır. Mövcud vizual üsluba uyğun işləmək və faylları redaktə edilə bilən formatda təhvil vermək tələb olunur.',
    requiredSkills: [
      'Canva',
      'Adobe Illustrator',
      'Tipoqrafiya',
      'Vizual kommunikasiya',
    ],
    workFormat: 'Onlayn',
    location: 'Onlayn',
    commitment: 'Ayda 3-4 vizual',
    buttonText: 'Müraciət et',
    status: 'active',
  },
  {
    id: 'skill-007',
    title: 'Excel-də sorğu nəticələrinin təhlilinə kömək',
    categoryId: 'ms-office',
    description:
      'Tələbə məmnuniyyəti sorğusunun cavabları Excel-də təmizlənəcək, cədvəlləşdiriləcək və diaqramlarla təqdim olunacaq. Əsas formul və pivot table bilikləri olan tələbə axtarılır.',
    requiredSkills: [
      'Excel formulaları',
      'Pivot Table',
      'Diaqramlar',
      'Məlumatların təmizlənməsi',
    ],
    workFormat: 'Hibrid',
    location: 'Qarabağ Universiteti, Xankəndi',
    commitment: 'Təxminən 10 saatlıq tapşırıq',
    buttonText: 'Müraciət et',
    status: 'active',
  },
  {
    id: 'skill-008',
    title: 'Türk dili–Azərbaycan dili mətnlərinin tərcüməsi və redaktəsi',
    categoryId: 'tercume',
    description:
      'Tələbə təşəbbüsünün maarifləndirici materialları türk dilindən Azərbaycan dilinə uyğunlaşdırılacaq. Təbii ifadə, orfoqrafiya və terminoloji uyğunluğa diqqət edən tələbə tələb olunur.',
    requiredSkills: ['Türk dili', 'Azərbaycan dili', 'Tərcümə', 'Korrektə'],
    workFormat: 'Onlayn',
    location: 'Onlayn',
    commitment: 'Həftədə 2-3 saat',
    buttonText: 'Müraciət et',
    status: 'active',
  },
]

export const events = [
  {
    id: 'event-001',
    title: 'Qarabağ Universitetində Tələbə İnnovasiyaları Hakatonu',
    categoryId: 'hakaton',
    description:
      'Komandalar kampus həyatı, rəqəmsal xidmətlər və dayanıqlı inkişaf mövzularında prototiplər hazırlayacaqlar. Proqramlaşdırma, dizayn və biznes ideyaları olan tələbələr iştirak edə bilər.',
    requiredSkills: ['Proqramlaşdırma', 'UI/UX', 'Komanda işi', 'Təqdimat'],
    date: '2027-02-12',
    startTime: '10:00',
    endTime: '18:00',
    format: 'Əyani',
    location: 'Qarabağ Universiteti, Xankəndi',
    registrationDeadline: '2027-02-05',
    buttonText: 'İştirak et',
    status: 'upcoming',
  },
  {
    id: 'event-002',
    title: 'Akademik yazı və elmi mənbələrdən istifadə seminarı',
    categoryId: 'seminar',
    description:
      'Seminarda elmi məqalənin strukturu, mənbələrin düzgün göstərilməsi və akademik dürüstlük prinsipləri izah olunacaq. Bakalavr tələbələri üçün nəzərdə tutulub.',
    requiredSkills: ['Akademik yazı', 'Tədqiqat', 'Mənbələrlə iş'],
    date: '2027-01-20',
    startTime: '14:00',
    endTime: '16:00',
    format: 'Əyani',
    location: 'Qarabağ Universiteti, əsas tədris binası',
    registrationDeadline: '2027-01-17',
    buttonText: 'İştirak et',
    status: 'upcoming',
  },
  {
    id: 'event-003',
    title: 'Figma ilə mobil tətbiq prototipinin hazırlanması',
    categoryId: 'workshop',
    description:
      'İştirakçılar Figma alətində mobil tətbiqin əsas ekranlarını, komponentlərini və kliklənə bilən prototipini hazırlayacaqlar. Noutbukla iştirak tövsiyə olunur.',
    requiredSkills: ['Figma', 'Dizayn düşüncəsi', 'UI/UX'],
    date: '2027-02-03',
    startTime: '11:00',
    endTime: '15:00',
    format: 'Əyani',
    location: 'Qarabağ Universiteti, kompüter laboratoriyası',
    registrationDeadline: '2027-01-30',
    buttonText: 'İştirak et',
    status: 'upcoming',
  },
  {
    id: 'event-004',
    title: 'CV və müsahibəyə hazırlıq üzrə karyera təlimi',
    categoryId: 'telim',
    description:
      'Təlimdə tələbələr CV-nin strukturunu, təcrübə və layihələrin təqdim edilməsini, müsahibə suallarına cavab vermə üsullarını praktiki tapşırıqlarla öyrənəcəklər.',
    requiredSkills: ['Kommunikasiya', 'Özünü təqdimetmə', 'CV hazırlığı'],
    date: '2027-01-27',
    startTime: '13:00',
    endTime: '16:00',
    format: 'Hibrid',
    location: 'Qarabağ Universiteti, Xankəndi / onlayn qoşulma',
    registrationDeadline: '2027-01-24',
    buttonText: 'İştirak et',
    status: 'upcoming',
  },
  {
    id: 'event-005',
    title: 'Tələbə startap ideyaları müsabiqəsi',
    categoryId: 'musabiqe',
    description:
      'Tələbələr sosial və texnoloji problemlərə yönəlmiş startap ideyalarını təqdim edəcəklər. Seçilən komandalar ideyanın yoxlanması və təqdimat bacarıqları üzrə mentor dəstəyi alacaqlar.',
    requiredSkills: ['Biznes modeli', 'Problem həlli', 'Komanda işi', 'Təqdimat'],
    date: '2027-03-10',
    startTime: '09:30',
    endTime: '17:00',
    format: 'Əyani',
    location: 'Qarabağ Universiteti, akt zalı',
    registrationDeadline: '2027-03-03',
    buttonText: 'İştirak et',
    status: 'upcoming',
  },
  {
    id: 'event-006',
    title: 'Rəqəmsal transformasiya və regionların inkişafı konfransı',
    categoryId: 'konfrans',
    description:
      'Konfransda rəqəmsal texnologiyaların təhsil, sahibkarlıq və regional inkişaf sahələrində tətbiqi müzakirə olunacaq. Tələbələr dinləyici və könüllü kimi qoşula bilərlər.',
    requiredSkills: ['Tədqiqat', 'Kommunikasiya', 'İngilis dili'],
    date: '2027-04-15',
    startTime: '10:00',
    endTime: '16:30',
    format: 'Əyani',
    location: 'Qarabağ Universiteti, konfrans zalı',
    registrationDeadline: '2027-04-08',
    buttonText: 'İştirak et',
    status: 'upcoming',
  },
  {
    id: 'event-007',
    title: 'Tələbə klubları və layihə komandaları üçün tanışlıq görüşü',
    categoryId: 'networking',
    description:
      'Müxtəlif fakültələrdən olan tələbələr maraq dairələrini bölüşəcək, yeni əməkdaşlıq imkanları və layihə komandaları haqqında məlumat alacaqlar.',
    requiredSkills: ['Ünsiyyət', 'Şəbəkələşmə', 'Komanda işi'],
    date: '2027-01-15',
    startTime: '15:00',
    endTime: '17:00',
    format: 'Əyani',
    location: 'Qarabağ Universiteti, tələbə məkanı',
    registrationDeadline: '2027-01-13',
    buttonText: 'İştirak et',
    status: 'upcoming',
  },
  {
    id: 'event-008',
    title: 'Qarabağ Universiteti Karyera Günü 2027',
    categoryId: 'karyera-gunu',
    description:
      'Tələbələr şirkət və təşkilat nümayəndələri ilə görüşəcək, təcrübə imkanları, vakansiyalar və peşəkar inkişaf istiqamətləri barədə məlumat əldə edəcəklər.',
    requiredSkills: ['Karyera planlaması', 'Kommunikasiya', 'CV hazırlığı'],
    date: '2027-03-24',
    startTime: '10:00',
    endTime: '16:00',
    format: 'Əyani',
    location: 'Qarabağ Universiteti, Xankəndi',
    registrationDeadline: '2027-03-19',
    buttonText: 'İştirak et',
    status: 'upcoming',
  },
]

export const uiMessages = {
  success: {
    registration: {
      title: 'Qeydiyyat uğurla tamamlandı',
      message: 'Tədbirdə iştirak üçün müraciətiniz qəbul edildi.',
    },
    listing_created: {
      title: 'Elanınız dərc olundu',
      message: 'Elanınız platformada yayımlandı və digər tələbələr üçün əlçatandır.',
    },
    saved: {
      title: 'Dəyişikliklər yadda saxlanıldı',
      message: 'Yenilənmiş məlumatlarınız uğurla sistemə əlavə edildi.',
    },
    application_sent: {
      title: 'Müraciətiniz göndərildi',
      message:
        'Sorğunuz elan müəllifinə çatdırıldı. Cavab verildikdə bildiriş alacaqsınız.',
    },
  },
  error: {
    invalid_email: {
      title: 'E-poçt ünvanı düzgün deyil',
      message:
        'Zəhmət olmasa etibarlı e-poçt ünvanı daxil edin (məsələn: ad@qu.edu.az).',
    },
    required_fields: {
      title: 'Məcburi xanalar doldurulmayıb',
      message: 'Davam etmək üçün bütün tələb olunan sahələri doldurun.',
    },
    network: {
      title: 'İnternet bağlantısı kəsilib',
      message:
        'Şəbəkə bağlantınızı yoxlayın və səhifəni yeniləyərək təkrar cəhd edin.',
    },
    server: {
      title: 'Texniki xəta baş verdi',
      message:
        'Sistemdə müvəqqəti nasazlıq yaranıb. Bir qədər sonra yenidən cəhd edin.',
    },
    submission: {
      title: 'Məlumatlar göndərilmədi',
      message:
        'Sorğunun icrası zamanı xəta baş verdi. Zəhmət olmasa bir neçə saniyə sonra yenidən yoxlayın.',
    },
  },
  warning: {
    registration_closed: {
      title: 'Qeydiyyat müddəti başa çatıb',
      message: 'Bu tədbir üzrə müraciətlərin qəbulu dayandırılıb.',
    },
    duplicate_registration: {
      title: 'Artıq qeydiyyatdan keçmisiniz',
      message:
        'Bu tədbir üçün qeydiyyatınız sistemdə mövcuddur. Yenidən müraciət etməyə ehtiyac yoxdur.',
    },
  },
  empty: {
    no_events: {
      title: 'Aktiv tədbir tapılmadı',
      message:
        'Hazırda bu bölmədə göstəriləcək tədbir yoxdur. Yeni tədbirlər üçün daha sonra yenidən yoxlayın.',
      action: 'Filtrləri təmizlə',
    },
    no_search_results: {
      title: 'Axtarış nəticəsi tapılmadı',
      message:
        'Daxil etdiyiniz açar sözə uyğun nəticə yoxdur. Sözün düzgün yazıldığını yoxlayın və ya başqa açar söz sınayın.',
      action: 'Axtarışı təmizlə',
    },
  },
}

const ALL_CATEGORY_DEFINITIONS = [
  ...skillCategories,
  ...eventCategories,
  ...categories,
]

export function getCategoryName(categoryId) {
  if (!categoryId) return ''
  const found = ALL_CATEGORY_DEFINITIONS.find((cat) => cat.id === categoryId)
  return found ? found.name : categoryId
}

export const mockEvents = events
export const mockSkills = skillAds
