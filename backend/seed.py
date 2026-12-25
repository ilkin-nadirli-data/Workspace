import json
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

import models
from auth import get_password_hash
from database import Base, SessionLocal, engine

SEED_USERS = [
    {
        "full_name": "Fatimə Məmmədova",
        "email": "fatime.memmedova@qu.edu.az",
        "faculty": "Mühəndislik fakültəsi, Kompüter elmləri",
    },
    {
        "full_name": "Murad Hüseynli",
        "email": "murad.huseynli@qu.edu.az",
        "faculty": "Mühəndislik fakültəsi, Kompüter mühəndisliyi",
    },
    {
        "full_name": "Nəzrin Quliyeva",
        "email": "nezrin.quliyeva@qu.edu.az",
        "faculty": "Pedaqogika fakültəsi, Xarici dil müəllimliyi",
    },
    {
        "full_name": "Kamran Əliyev",
        "email": "kamran.aliyev@qu.edu.az",
        "faculty": "İqtisadiyyat fakültəsi, Maliyyə",
    },
    {
        "full_name": "Tunar Rəhimov",
        "email": "tunar.rehimov@qu.edu.az",
        "faculty": "Mühəndislik fakültəsi, Elektrik və elektronika mühəndisliyi",
    },
    {
        "full_name": "Aysel Həsənli",
        "email": "aysel.hesenli@qu.edu.az",
        "faculty": "İncəsənət fakültəsi, Qrafik dizayn",
    },
    {
        "full_name": "Orxan Babayev",
        "email": "orxan.babayev@qu.edu.az",
        "faculty": "Pedaqogika fakültəsi, Riyaziyyat və informatika müəllimliyi",
    },
    {
        "full_name": "Ləman Kərimova",
        "email": "leman.kerimova@qu.edu.az",
        "faculty": "İqtisadiyyat fakültəsi, Biznesin idarə edilməsi",
    },
]

# 8 dedicated skillAds (skillCategories) + 7 project/team listings from mockData
SEED_SKILLS = [
    # --- skillAds (skill-001 .. skill-008) ---
    {
        "title": "Tələbə layihəsi üçün UI/UX dizayner axtarılır",
        "category": "Dizayn",
        "description": (
            "Universitet tələbələri üçün tədbir və layihə elanlarını birləşdirən mobil "
            "platformanın prototipi hazırlanır. Figma-da istifadəçi axınları, wireframe "
            "və yüksək dəqiqlikli ekranlar hazırlamağa kömək edəcək tələbə axtarılır."
        ),
        "required_skills": ["Figma", "UI/UX dizayn", "Wireframing", "Komanda işi"],
        "work_format": "Hibrid",
        "location": "Xankəndi",
        "commitment": "Həftədə 5-6 saat",
        "button_text": "Müraciət et",
        "price": "Komanda layihəsi",
        "contact_info": "aysel.hesenli@qu.edu.az · Telegram: @aysel_uiux",
        "status": "active",
        "owner_email": "aysel.hesenli@qu.edu.az",
    },
    {
        "title": "Təqdimat və hesabatların hazırlanması üçün MS Office bilən tələbə",
        "category": "MS Office",
        "description": (
            "Tələbə elmi klubunun fəaliyyəti üzrə aylıq hesabat və təqdimatların "
            "hazırlanmasına dəstək lazımdır. PowerPoint slaydlarının tərtibatı, Excel "
            "cədvəllərinin formatlanması və Word sənədlərinin redaktəsi əsas işlərdir."
        ),
        "required_skills": [
            "Microsoft Word",
            "Microsoft Excel",
            "Microsoft PowerPoint",
            "Diqqətlilik",
        ],
        "work_format": "Əyani",
        "location": "Qarabağ Universiteti, Xankəndi",
        "commitment": "Həftədə 4 saat",
        "button_text": "Müraciət et",
        "price": "Könüllü / Sertifikat",
        "contact_info": "leman.kerimova@qu.edu.az · Telegram: @leman_office",
        "status": "active",
        "owner_email": "leman.kerimova@qu.edu.az",
    },
    {
        "title": "Azərbaycan–İngilis dili üzrə tərcüməçi tələb olunur",
        "category": "Tərcümə",
        "description": (
            "Tələbə konfransının elanları, qısa məlumat vərəqləri və iştirakçı "
            "təlimatlarının Azərbaycan dilindən ingilis dilinə tərcüməsinə kömək edəcək "
            "tələbə axtarılır. Mətnlərin mənasını qorumaq və terminologiyada ardıcıllıq vacibdir."
        ),
        "required_skills": [
            "İngilis dili",
            "Azərbaycan dili",
            "Yazılı tərcümə",
            "Redaktə",
        ],
        "work_format": "Onlayn",
        "location": "Onlayn",
        "commitment": "Tapşırıq əsasında, həftədə 3-5 saat",
        "button_text": "Müraciət et",
        "price": "Razılaşma yolu ilə",
        "contact_info": "nezrin.quliyeva@qu.edu.az · Telegram: @nezrin_translate",
        "status": "active",
        "owner_email": "nezrin.quliyeva@qu.edu.az",
    },
    {
        "title": "FİFSSPACE prototipi üçün frontend proqramçı",
        "category": "Proqramlaşdırma",
        "description": (
            "Tələbə komandası elanların siyahısı, kateqoriya filtrləri və tədbir kartları "
            "üzərində işləyir. React və JavaScript bilən, mövcud komponentləri "
            "təkmilləşdirmək istəyən tələbə komandaya dəvət olunur."
        ),
        "required_skills": ["JavaScript", "React", "HTML", "CSS", "Git"],
        "work_format": "Hibrid",
        "location": "Qarabağ Universiteti, Xankəndi",
        "commitment": "Həftədə 6-8 saat",
        "button_text": "Komandaya qoşul",
        "price": "Komanda üzvlüyü",
        "contact_info": "murad.huseynli@qu.edu.az · Telegram: @murad_dev",
        "status": "active",
        "owner_email": "murad.huseynli@qu.edu.az",
    },
    {
        "title": "Riyaziyyat fənni üzrə həmyaşıd repetitor",
        "category": "Dərs / Repetitorluq",
        "description": (
            "Birinci kurs tələbələrinə məktəb riyaziyyatı və ali riyaziyyata giriş "
            "mövzularında həftəlik dəstək sessiyaları təşkil ediləcək. Mövzuları sadə "
            "izah edə bilən və məsuliyyətli tələbə-repetitor axtarılır."
        ),
        "required_skills": [
            "Riyaziyyat",
            "İzah etmə bacarığı",
            "Ünsiyyət",
            "Planlaşdırma",
        ],
        "work_format": "Əyani",
        "location": "Qarabağ Universiteti, Xankəndi",
        "commitment": "Həftədə 2 sessiya",
        "button_text": "Müraciət et",
        "price": "Ödənişsiz",
        "contact_info": "orxan.babayev@qu.edu.az · Telegram: @orxan_math",
        "status": "active",
        "owner_email": "orxan.babayev@qu.edu.az",
    },
    {
        "title": "Tələbə elmi jurnalına qrafik dizayn dəstəyi",
        "category": "Dizayn",
        "description": (
            "Elmi klubun elektron bülleteni üçün üz qabığı, infoqrafika və sosial media "
            "vizualları hazırlanmalıdır. Mövcud vizual üsluba uyğun işləmək və faylları "
            "redaktə edilə bilən formatda təhvil vermək tələb olunur."
        ),
        "required_skills": [
            "Canva",
            "Adobe Illustrator",
            "Tipoqrafiya",
            "Vizual kommunikasiya",
        ],
        "work_format": "Onlayn",
        "location": "Onlayn",
        "commitment": "Ayda 3-4 vizual",
        "button_text": "Müraciət et",
        "price": "Razılaşma yolu ilə",
        "contact_info": "aysel.hesenli@qu.edu.az · Telegram: @aysel_design",
        "status": "active",
        "owner_email": "aysel.hesenli@qu.edu.az",
    },
    {
        "title": "Excel-də sorğu nəticələrinin təhlilinə kömək",
        "category": "MS Office",
        "description": (
            "Tələbə məmnuniyyəti sorğusunun cavabları Excel-də təmizlənəcək, "
            "cədvəlləşdiriləcək və diaqramlarla təqdim olunacaq. Əsas formul və pivot "
            "table bilikləri olan tələbə axtarılır."
        ),
        "required_skills": [
            "Excel formulaları",
            "Pivot Table",
            "Diaqramlar",
            "Məlumatların təmizlənməsi",
        ],
        "work_format": "Hibrid",
        "location": "Qarabağ Universiteti, Xankəndi",
        "commitment": "Təxminən 10 saatlıq tapşırıq",
        "button_text": "Müraciət et",
        "price": "Razılaşma yolu ilə",
        "contact_info": "kamran.aliyev@qu.edu.az · Telegram: @kamran_excel",
        "status": "active",
        "owner_email": "kamran.aliyev@qu.edu.az",
    },
    {
        "title": "Türk dili–Azərbaycan dili mətnlərinin tərcüməsi və redaktəsi",
        "category": "Tərcümə",
        "description": (
            "Tələbə təşəbbüsünün maarifləndirici materialları türk dilindən Azərbaycan "
            "dilinə uyğunlaşdırılacaq. Təbii ifadə, orfoqrafiya və terminoloji uyğunluğa "
            "diqqət edən tələbə tələb olunur."
        ),
        "required_skills": ["Türk dili", "Azərbaycan dili", "Tərcümə", "Korrektə"],
        "work_format": "Onlayn",
        "location": "Onlayn",
        "commitment": "Həftədə 2-3 saat",
        "button_text": "Müraciət et",
        "price": "Ödənişsiz / Könüllü",
        "contact_info": "nezrin.quliyeva@qu.edu.az · Telegram: @nezrin_tr",
        "status": "active",
        "owner_email": "nezrin.quliyeva@qu.edu.az",
    },
    # --- Preserved project & team listings from mockData ---
    {
        "title": '"EcoTrack" — Tullantıların ağıllı çeşidlənməsi startapı',
        "category": "Startap layihələri",
        "description": (
            "Süni intellekt dəstəkli təkrar emal məntəqələri xəritəsi və bonus sistemi "
            "üzərində işləyirik. Biznes planın hazırlanması və investor təqdimatları "
            "üçün maliyyə və marketinq bilikləri olan tələbə axtarılır."
        ),
        "required_skills": ["Marketinq", "Maliyyə", "Təqdimat"],
        "work_format": "Hibrid",
        "location": "Qarabağ Universiteti, Xankəndi",
        "commitment": "Həftədə 5 saat",
        "button_text": "Müraciət et",
        "price": "Komanda ortaqlığı",
        "contact_info": "kamran.aliyev@qu.edu.az · Telegram: @kamran_ecotrack",
        "status": "active",
        "owner_email": "kamran.aliyev@qu.edu.az",
    },
    {
        "title": "Süni intellektin təhsildə tətbiqi üzrə elmi məqalə",
        "category": "Elmi tədqiqatlar",
        "description": (
            "Ali məktəb tələbələrinin fərdi öyrənmə trayektoriyalarının analizi mövzusunda "
            "beynəlxalq konfrans üçün birgə elmi məqalə hazırlayırıq. Statistik təhlil və "
            "akademik yazı bacarığı olan 2 tədqiqatçı tələbə dəvət olunur."
        ),
        "required_skills": ["Elmi araşdırma", "Statistika", "Akademik yazı"],
        "work_format": "Hibrid",
        "location": "Qarabağ Universiteti, Xankəndi",
        "commitment": "Həftədə 4 saat",
        "button_text": "Komandaya qoşul",
        "price": "Elmi həmmüəlliflik",
        "contact_info": "fatime.memmedova@qu.edu.az · Telegram: @fatime_research",
        "status": "active",
        "owner_email": "fatime.memmedova@qu.edu.az",
    },
    {
        "title": "Data Analitika üzrə Ödənişsiz Yay Təcrübəsi",
        "category": "Təcrübə proqramları",
        "description": (
            "Real biznes dataları üzərində işləmək və SQL, Python kitabxanaları ilə "
            "hesabatlar hazırlamaq istəyən 3-cü və 4-cü kurs tələbələri üçün 2 aylıq "
            "praktiki təcrübə proqramı elan olunur."
        ),
        "required_skills": ["Data analitika", "Python", "Məlumatların təhlili"],
        "work_format": "Hibrid",
        "location": "Xankəndi",
        "commitment": "2 ay · Həftədə 10 saat",
        "button_text": "Müraciət et",
        "price": "Ödənişsiz",
        "contact_info": "fatime.memmedova@qu.edu.az · Telegram: @fatime_data",
        "status": "active",
        "owner_email": "fatime.memmedova@qu.edu.az",
    },
    {
        "title": '"AgroBot" — Avtonom Suvarma Robotu',
        "category": "Mühəndislik və texniki bacarıqlar",
        "description": (
            "Torpağın rütubətini ölçərək avtomatik suvarma aparan mikrocontroller əsaslı "
            "robot modeli qururuq. Arduino/ESP32 və 3D modelləşdirmə sahəsində anlayışı "
            "olan tələbələri komandamıza gözləyirik."
        ),
        "required_skills": ["Robototexnika", "Elektronika", "3D modelləşdirmə"],
        "work_format": "Əyani",
        "location": "Qarabağ Universiteti, Mühəndislik laboratoriyası",
        "commitment": "Həftədə 6 saat",
        "button_text": "Komandaya qoşul",
        "price": "Komanda üzvlüyü",
        "contact_info": "tunar.rehimov@qu.edu.az · Telegram: @tunar_agrobot",
        "status": "active",
        "owner_email": "tunar.rehimov@qu.edu.az",
    },
    {
        "title": "Xüsusi qayğıya ehtiyacı olan şagirdlər üçün interaktiv dərs vəsaitləri",
        "category": "Təhsil və pedaqogika",
        "description": (
            "İbtidai sinif şagirdləri üçün vizual və oyun əsaslı riyaziyyat tapşırıqları "
            "hazırlayırıq. Pedaqoji yanaşması güclü olan tələbələr və qrafik dizaynerlərlə "
            "əməkdaşlıq etmək istəyirik."
        ),
        "required_skills": ["Təhsil və pedaqogika", "Qrafik dizayn", "Kontent yaratmaq"],
        "work_format": "Əyani",
        "location": "Qarabağ Universiteti, Xankəndi",
        "commitment": "Həftədə 3-4 saat",
        "button_text": "Layihəyə qoşul",
        "price": "Könüllü layihə",
        "contact_info": "orxan.babayev@qu.edu.az · Telegram: @orxan_edu",
        "status": "active",
        "owner_email": "orxan.babayev@qu.edu.az",
    },
    {
        "title": "Erasmus+ və Beynəlxalq Təqaüdlərə Birgə Hazırlıq Qrupu",
        "category": "Təqaüd proqramları",
        "description": (
            "Xaricdə təhsil və mübadilə proqramlarına sənəd hazırlayan tələbələr üçün "
            "motivasiya məktubu (Motivation Letter) və müsahibə hazırlığı üzrə həmyaşıd "
            "dəstək qrupu yaradılır."
        ),
        "required_skills": ["İngilis dili", "Akademik yazı", "Tərcümə"],
        "work_format": "Hibrid",
        "location": "Qarabağ Universiteti, Kitabxana",
        "commitment": "Həftədə 2 görüş",
        "button_text": "Komandaya qoşul",
        "price": "Ödənişsiz",
        "contact_info": "nezrin.quliyeva@qu.edu.az · Telegram: @nezrin_erasmus",
        "status": "active",
        "owner_email": "nezrin.quliyeva@qu.edu.az",
    },
    {
        "title": '"CyberShield" CTF (Capture The Flag) Komandası',
        "category": "Beynəlxalq proqramlar",
        "description": (
            "Beynəlxalq onlayn kibertəhlükəsizlik yarışlarında universitetimizi təmsil "
            "etmək üçün şəbəkə təhlükəsizliyi və kriptoqrafiya ilə maraqlanan tələbələr axtarılır."
        ),
        "required_skills": ["Kibertəhlükəsizlik", "Proqramlaşdırma", "Problem həlli"],
        "work_format": "Onlayn",
        "location": "Onlayn",
        "commitment": "Həftədə 5 saat",
        "button_text": "Layihəyə qoşul",
        "price": "Komanda üzvlüyü",
        "contact_info": "murad.huseynli@qu.edu.az · Telegram: @murad_cybershield",
        "status": "active",
        "owner_email": "murad.huseynli@qu.edu.az",
    },
]

# 8 dedicated events (event-001 .. event-008) matching eventCategories
SEED_EVENTS = [
    {
        "title": "Qarabağ Universitetində Tələbə İnnovasiyaları Hakatonu",
        "category": "Hakaton",
        "description": (
            "Komandalar kampus həyatı, rəqəmsal xidmətlər və dayanıqlı inkişaf mövzularında "
            "prototiplər hazırlayacaqlar. Proqramlaşdırma, dizayn və biznes ideyaları olan "
            "tələbələr iştirak edə bilər."
        ),
        "required_skills": ["Proqramlaşdırma", "UI/UX", "Komanda işi", "Təqdimat"],
        "date": "2027-02-12",
        "start_time": "10:00",
        "end_time": "18:00",
        "format": "Əyani",
        "location": "Qarabağ Universiteti, Xankəndi",
        "registration_deadline": "2027-02-05",
        "organizer": "Qarabağ Universiteti İT və İnnovasiya Mərkəzi",
        "button_text": "İştirak et",
        "status": "upcoming",
        "image_url": None,
        "max_participants": 80,
    },
    {
        "title": "Akademik yazı və elmi mənbələrdən istifadə seminarı",
        "category": "Seminar",
        "description": (
            "Seminarda elmi məqalənin strukturu, mənbələrin düzgün göstərilməsi və "
            "akademik dürüstlük prinsipləri izah olunacaq. Bakalavr tələbələri üçün nəzərdə tutulub."
        ),
        "required_skills": ["Akademik yazı", "Tədqiqat", "Mənbələrlə iş"],
        "date": "2027-01-20",
        "start_time": "14:00",
        "end_time": "16:00",
        "format": "Əyani",
        "location": "Qarabağ Universiteti, əsas tədris binası",
        "registration_deadline": "2027-01-17",
        "organizer": "Tələbə Elmi Cəmiyyəti",
        "button_text": "İştirak et",
        "status": "upcoming",
        "image_url": None,
        "max_participants": 60,
    },
    {
        "title": "Figma ilə mobil tətbiq prototipinin hazırlanması",
        "category": "Vörkşop",
        "description": (
            "İştirakçılar Figma alətində mobil tətbiqin əsas ekranlarını, komponentlərini "
            "və kliklənə bilən prototipini hazırlayacaqlar. Noutbukla iştirak tövsiyə olunur."
        ),
        "required_skills": ["Figma", "Dizayn düşüncəsi", "UI/UX"],
        "date": "2027-02-03",
        "start_time": "11:00",
        "end_time": "15:00",
        "format": "Əyani",
        "location": "Qarabağ Universiteti, kompüter laboratoriyası",
        "registration_deadline": "2027-01-30",
        "organizer": "Dizayn və Yaradıcılıq Klubu",
        "button_text": "İştirak et",
        "status": "upcoming",
        "image_url": None,
        "max_participants": 35,
    },
    {
        "title": "CV və müsahibəyə hazırlıq üzrə karyera təlimi",
        "category": "Təlim",
        "description": (
            "Təlimdə tələbələr CV-nin strukturunu, təcrübə və layihələrin təqdim edilməsini, "
            "müsahibə suallarına cavab vermə üsullarını praktiki tapşırıqlarla öyrənəcəklər."
        ),
        "required_skills": ["Kommunikasiya", "Özünü təqdimetmə", "CV hazırlığı"],
        "date": "2027-01-27",
        "start_time": "13:00",
        "end_time": "16:00",
        "format": "Hibrid",
        "location": "Qarabağ Universiteti, Xankəndi / onlayn qoşulma",
        "registration_deadline": "2027-01-24",
        "organizer": "Karyera və Məzunlarla İş Mərkəzi",
        "button_text": "İştirak et",
        "status": "upcoming",
        "image_url": None,
        "max_participants": 70,
    },
    {
        "title": "Tələbə startap ideyaları müsabiqəsi",
        "category": "Müsabiqə",
        "description": (
            "Tələbələr sosial və texnoloji problemlərə yönəlmiş startap ideyalarını təqdim "
            "edəcəklər. Seçilən komandalar ideyanın yoxlanması və təqdimat bacarıqları "
            "üzrə mentor dəstəyi alacaqlar."
        ),
        "required_skills": [
            "Biznes modeli",
            "Problem həlli",
            "Komanda işi",
            "Təqdimat",
        ],
        "date": "2027-03-10",
        "start_time": "09:30",
        "end_time": "17:00",
        "format": "Əyani",
        "location": "Qarabağ Universiteti, akt zalı",
        "registration_deadline": "2027-03-03",
        "organizer": "Qarabağ Universiteti Startap İnkubasiya Mərkəzi",
        "button_text": "İştirak et",
        "status": "upcoming",
        "image_url": None,
        "max_participants": 100,
    },
    {
        "title": "Rəqəmsal transformasiya və regionların inkişafı konfransı",
        "category": "Konfrans",
        "description": (
            "Konfransda rəqəmsal texnologiyaların təhsil, sahibkarlıq və regional inkişaf "
            "sahələrində tətbiqi müzakirə olunacaq. Tələbələr dinləyici və könüllü kimi qoşula bilərlər."
        ),
        "required_skills": ["Tədqiqat", "Kommunikasiya", "İngilis dili"],
        "date": "2027-04-15",
        "start_time": "10:00",
        "end_time": "16:30",
        "format": "Əyani",
        "location": "Qarabağ Universiteti, konfrans zalı",
        "registration_deadline": "2027-04-08",
        "organizer": "Qarabağ Universiteti Elmi Şurası",
        "button_text": "İştirak et",
        "status": "upcoming",
        "image_url": None,
        "max_participants": 150,
    },
    {
        "title": "Tələbə klubları və layihə komandaları üçün tanışlıq görüşü",
        "category": "Şəbəkələşmə (Networking)",
        "description": (
            "Müxtəlif fakültələrdən olan tələbələr maraq dairələrini bölüşəcək, yeni "
            "əməkdaşlıq imkanları və layihə komandaları haqqında məlumat alacaqlar."
        ),
        "required_skills": ["Ünsiyyət", "Şəbəkələşmə", "Komanda işi"],
        "date": "2027-01-15",
        "start_time": "15:00",
        "end_time": "17:00",
        "format": "Əyani",
        "location": "Qarabağ Universiteti, tələbə məkanı",
        "registration_deadline": "2027-01-13",
        "organizer": "Tələbə Gənclər Təşkilatı",
        "button_text": "İştirak et",
        "status": "upcoming",
        "image_url": None,
        "max_participants": 90,
    },
    {
        "title": "Qarabağ Universiteti Karyera Günü 2027",
        "category": "Karyera günü",
        "description": (
            "Tələbələr şirkət və təşkilat nümayəndələri ilə görüşəcək, təcrübə imkanları, "
            "vakansiyalar və peşəkar inkişaf istiqamətləri barədə məlumat əldə edəcəklər."
        ),
        "required_skills": ["Karyera planlaması", "Kommunikasiya", "CV hazırlığı"],
        "date": "2027-03-24",
        "start_time": "10:00",
        "end_time": "16:00",
        "format": "Əyani",
        "location": "Qarabağ Universiteti, Xankəndi",
        "registration_deadline": "2027-03-19",
        "organizer": "Karyera və Məzunlarla İş Mərkəzi",
        "button_text": "İştirak et",
        "status": "upcoming",
        "image_url": None,
        "max_participants": 250,
    },
]

SEED_REGISTRATIONS = [
    ("fatime.memmedova@qu.edu.az", "Qarabağ Universitetində Tələbə İnnovasiyaları Hakatonu"),
    ("murad.huseynli@qu.edu.az", "Qarabağ Universitetində Tələbə İnnovasiyaları Hakatonu"),
    ("tunar.rehimov@qu.edu.az", "Qarabağ Universitetində Tələbə İnnovasiyaları Hakatonu"),
    ("aysel.hesenli@qu.edu.az", "Qarabağ Universitetində Tələbə İnnovasiyaları Hakatonu"),
    ("nezrin.quliyeva@qu.edu.az", "Akademik yazı və elmi mənbələrdən istifadə seminarı"),
    ("orxan.babayev@qu.edu.az", "Akademik yazı və elmi mənbələrdən istifadə seminarı"),
    ("aysel.hesenli@qu.edu.az", "Figma ilə mobil tətbiq prototipinin hazırlanması"),
    ("murad.huseynli@qu.edu.az", "Figma ilə mobil tətbiq prototipinin hazırlanması"),
    ("leman.kerimova@qu.edu.az", "CV və müsahibəyə hazırlıq üzrə karyera təlimi"),
    ("kamran.aliyev@qu.edu.az", "CV və müsahibəyə hazırlıq üzrə karyera təlimi"),
    ("kamran.aliyev@qu.edu.az", "Tələbə startap ideyaları müsabiqəsi"),
    ("fatime.memmedova@qu.edu.az", "Rəqəmsal transformasiya və regionların inkişafı konfransı"),
    ("orxan.babayev@qu.edu.az", "Tələbə klubları və layihə komandaları üçün tanışlıq görüşü"),
    ("nezrin.quliyeva@qu.edu.az", "Tələbə klubları və layihə komandaları üçün tanışlıq görüşü"),
    ("leman.kerimova@qu.edu.az", "Qarabağ Universiteti Karyera Günü 2027"),
    ("tunar.rehimov@qu.edu.az", "Qarabağ Universiteti Karyera Günü 2027"),
]


def seed_database() -> dict:
    """Idempotently create missing tables and seed Qarabağ University users, skills, events, and registrations."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    inserted = {
        "users": 0,
        "skills": 0,
        "events": 0,
        "event_registrations": 0,
    }

    try:
        # 1. Idempotent Users seeding (unique key: email)
        users_by_email = {}
        password_hash = None

        for u_data in SEED_USERS:
            email_lower = u_data["email"].strip().lower()
            existing_user = (
                db.query(models.User)
                .filter(func.lower(models.User.email) == email_lower)
                .first()
            )
            if existing_user:
                users_by_email[email_lower] = existing_user
            else:
                if password_hash is None:
                    password_hash = get_password_hash("telebe2026")
                new_user = models.User(
                    full_name=u_data["full_name"],
                    email=email_lower,
                    hashed_password=password_hash,
                    faculty=u_data["faculty"],
                )
                db.add(new_user)
                db.flush()
                users_by_email[email_lower] = new_user
                inserted["users"] += 1

        # 2. Idempotent Skills seeding (unique check: title + user_id)
        for s_data in SEED_SKILLS:
            owner = users_by_email.get(s_data["owner_email"].lower())
            if not owner:
                continue
            existing_skill = (
                db.query(models.Skill)
                .filter(
                    models.Skill.title == s_data["title"],
                    models.Skill.user_id == owner.id,
                )
                .first()
            )
            if not existing_skill:
                db.add(
                    models.Skill(
                        title=s_data["title"],
                        description=s_data["description"],
                        category=s_data["category"],
                        required_skills=json.dumps(
                            s_data.get("required_skills", []), ensure_ascii=False
                        ),
                        work_format=s_data.get("work_format"),
                        location=s_data.get("location"),
                        commitment=s_data.get("commitment"),
                        button_text=s_data.get("button_text", "Müraciət et"),
                        price=s_data["price"],
                        contact_info=s_data["contact_info"],
                        status=s_data.get("status", "active"),
                        user_id=owner.id,
                    )
                )
                inserted["skills"] += 1

        # 3. Idempotent Events seeding (unique check: title + date)
        events_by_title = {}
        for e_data in SEED_EVENTS:
            existing_event = (
                db.query(models.Event)
                .filter(
                    models.Event.title == e_data["title"],
                    models.Event.date == e_data["date"],
                )
                .first()
            )
            if existing_event:
                events_by_title[e_data["title"]] = existing_event
            else:
                new_event = models.Event(
                    title=e_data["title"],
                    description=e_data["description"],
                    category=e_data["category"],
                    required_skills=json.dumps(
                        e_data.get("required_skills", []), ensure_ascii=False
                    ),
                    date=e_data["date"],
                    start_time=e_data.get("start_time"),
                    end_time=e_data.get("end_time"),
                    format=e_data.get("format", "Əyani"),
                    location=e_data["location"],
                    registration_deadline=e_data.get("registration_deadline"),
                    organizer=e_data["organizer"],
                    button_text=e_data.get("button_text", "İştirak et"),
                    status=e_data.get("status", "upcoming"),
                    image_url=e_data.get("image_url"),
                    max_participants=e_data.get("max_participants"),
                )
                db.add(new_event)
                db.flush()
                events_by_title[e_data["title"]] = new_event
                inserted["events"] += 1

        # 4. Idempotent Sample Event Registrations (unique check: user_id + event_id)
        for user_email, event_title in SEED_REGISTRATIONS:
            user_obj = users_by_email.get(user_email.lower())
            event_obj = events_by_title.get(event_title)
            if not user_obj or not event_obj:
                continue

            existing_reg = (
                db.query(models.EventRegistration)
                .filter(
                    models.EventRegistration.user_id == user_obj.id,
                    models.EventRegistration.event_id == event_obj.id,
                )
                .first()
            )
            if not existing_reg:
                db.add(
                    models.EventRegistration(
                        user_id=user_obj.id,
                        event_id=event_obj.id,
                    )
                )
                inserted["event_registrations"] += 1

        db.commit()

        totals = {
            "users": db.query(models.User).count(),
            "skills": db.query(models.Skill).count(),
            "events": db.query(models.Event).count(),
            "event_registrations": db.query(models.EventRegistration).count(),
        }
        return {"inserted": inserted, "totals": totals}
    except IntegrityError:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    summary = seed_database()
    ins = summary["inserted"]
    tot = summary["totals"]
    print(
        f"Seed tamamlandı | Yeni əlavə edilən: "
        f"users={ins['users']}, skills={ins['skills']}, events={ins['events']}, "
        f"event_registrations={ins['event_registrations']} | "
        f"Cəmi bazada: users={tot['users']}, skills={tot['skills']}, "
        f"events={tot['events']}, event_registrations={tot['event_registrations']}"
    )
