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

export const EVENT_CATEGORY_IDS = [
  'hakatonlar',
  'competitions',
  'volunteering',
  'workshops',
  'clubs',
  'conferences',
  'sports',
  'culture',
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

export function getCategoryName(categoryId) {
  const found = categories.find((cat) => cat.id === categoryId)
  return found ? found.name : categoryId || ''
}

export const mockEvents = mockData.filter((item) =>
  EVENT_CATEGORY_IDS.includes(item.categoryId)
)

export const mockSkills = mockData.filter((item) =>
  SKILL_CATEGORY_IDS.includes(item.categoryId)
)
