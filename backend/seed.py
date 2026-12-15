import models
from auth import get_password_hash
from database import Base, SessionLocal, engine


def seed_database() -> bool:
    """Create tables if missing and populate initial Azerbaijani seed data if empty."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if (
            db.query(models.User).count() > 0
            or db.query(models.Skill).count() > 0
            or db.query(models.Event).count() > 0
        ):
            return False

        default_password_hash = get_password_hash("telebe2026")

        users = [
            models.User(
                full_name="Fatimə Məmmədova",
                email="fatime.memmedova@qu.edu.az",
                hashed_password=default_password_hash,
                faculty="İnformasiya texnologiyaları fakültəsi, Kompüter elmləri",
            ),
            models.User(
                full_name="Murad Hüseynli",
                email="murad.huseynli@qu.edu.az",
                hashed_password=default_password_hash,
                faculty="Mühəndislik fakültəsi, Kompüter mühəndisliyi",
            ),
            models.User(
                full_name="Nəzrin Quliyeva",
                email="nezrin.quliyeva@qu.edu.az",
                hashed_password=default_password_hash,
                faculty="Təhsil fakültəsi, Xarici dil müəllimliyi",
            ),
            models.User(
                full_name="Kamran Əliyev",
                email="kamran.aliyev@qu.edu.az",
                hashed_password=default_password_hash,
                faculty="İqtisadiyyat fakültəsi, Maliyyə",
            ),
            models.User(
                full_name="Tunar Rəhimov",
                email="tunar.rehimov@qu.edu.az",
                hashed_password=default_password_hash,
                faculty="Mühəndislik fakültəsi, Elektrik və elektronika mühəndisliyi",
            ),
        ]
        db.add_all(users)
        db.flush()

        skills = [
            models.Skill(
                title='"EcoTrack" — Tullantıların ağıllı çeşidlənməsi startapı',
                description=(
                    "Süni intellekt dəstəkli təkrar emal məntəqələri xəritəsi və bonus sistemi "
                    "üzərində işləyirik. Biznes planın hazırlanması və investor təqdimatları "
                    "üçün maliyyə və marketinq bilikləri olan tələbə axtarılır."
                ),
                category="Startap layihələri",
                price="Komanda ortaqlığı",
                contact_info="kamran.aliyev@qu.edu.az · Telegram: @kamran_ecotrack",
                user_id=users[3].id,
            ),
            models.Skill(
                title="Süni intellektin təhsildə tətbiqi üzrə elmi məqalə",
                description=(
                    "Ali məktəb tələbələrinin fərdi öyrənmə trayektoriyalarının analizi mövzusunda "
                    "beynəlxalq konfrans üçün birgə elmi məqalə hazırlayırıq. Statistik təhlil və "
                    "akademik yazı bacarığı olan 2 tədqiqatçı tələbə dəvət olunur."
                ),
                category="Elmi tədqiqatlar",
                price="Elmi həmmüəlliflik",
                contact_info="fatime.memmedova@qu.edu.az · Telegram: @fatime_research",
                user_id=users[0].id,
            ),
            models.Skill(
                title="Data Analitika üzrə Ödənişsiz Yay Təcrübəsi",
                description=(
                    "Real biznes dataları üzərində işləmək və SQL, Python kitabxanaları ilə "
                    "hesabatlar hazırlamaq istəyən 3-cü və 4-cü kurs tələbələri üçün 2 aylıq "
                    "praktiki təcrübə proqramı elan olunur."
                ),
                category="Təcrübə proqramları",
                price="Ödənişsiz",
                contact_info="murad.huseynli@qu.edu.az · Telegram: @murad_data",
                user_id=users[1].id,
            ),
            models.Skill(
                title='"AgroBot" — Avtonom Suvarma Robotu',
                description=(
                    "Torpağın rütubətini ölçərək avtomatik suvarma aparan mikrocontroller əsaslı "
                    "robot modeli qururuq. Arduino/ESP32 və 3D modelləşdirmə sahəsində anlayışı "
                    "olan tələbələri komandamıza gözləyirik."
                ),
                category="Mühəndislik və texniki bacarıqlar",
                price="Razılaşma yolu ilə",
                contact_info="tunar.rehimov@qu.edu.az · Telegram: @tunar_agrobot",
                user_id=users[4].id,
            ),
            models.Skill(
                title="Xüsusi qayğıya ehtiyacı olan şagirdlər üçün interaktiv dərs vəsaitləri",
                description=(
                    "İbtidai sinif şagirdləri üçün vizual və oyun əsaslı riyaziyyat tapşırıqları "
                    "hazırlayırıq. Pedaqoji yanaşması güclü olan tələbələr və qrafik dizaynerlərlə "
                    "əməkdaşlıq etmək istəyirik."
                ),
                category="Təhsil və pedaqogika",
                price="Könüllü layihə",
                contact_info="nezrin.quliyeva@qu.edu.az · Telegram: @nezrin_edu",
                user_id=users[2].id,
            ),
            models.Skill(
                title="Erasmus+ və Beynəlxalq Təqaüdlərə Birgə Hazırlıq Qrupu",
                description=(
                    "Xaricdə təhsil və mübadilə proqramlarına sənəd hazırlayan tələbələr üçün "
                    "motivasiya məktubu (Motivation Letter) və müsahibə hazırlığı üzrə həmyaşıd "
                    "dəstək qrupu yaradılır."
                ),
                category="Təqaüd proqramları",
                price="Ödənişsiz",
                contact_info="nezrin.quliyeva@qu.edu.az · Telegram: @nezrin_erasmus",
                user_id=users[2].id,
            ),
            models.Skill(
                title='"CyberShield" CTF (Capture The Flag) Komandası',
                description=(
                    "Beynəlxalq onlayn kibertəhlükəsizlik yarışlarında universitetimizi təmsil "
                    "etmək üçün şəbəkə təhlükəsizliyi və kriptoqrafiya ilə maraqlanan tələbələr axtarılır."
                ),
                category="Beynəlxalq proqramlar",
                price="Komanda üzvlüyü",
                contact_info="murad.huseynli@qu.edu.az · Telegram: @murad_cybershield",
                user_id=users[1].id,
            ),
        ]
        db.add_all(skills)

        events = [
            models.Event(
                title='Hakaton "Smart Campus 2027"',
                description=(
                    "Universitet kampusunun rəqəmsallaşdırılması mövzusunda keçiriləcək 48 saatlıq "
                    "hakatona qoşulmaq üçün komandamıza 1 frontend/backend proqramçı və 1 UI/UX "
                    "dizayner axtarırıq. Prototip hazırlama təcrübəsi üstünlükdür."
                ),
                category="Hakatonlar",
                date="2027-02-15 10:00",
                location="Qarabağ Universiteti, İnnovasiya Mərkəzi",
                organizer="Qarabağ Universiteti İT Klubu",
                image_url=None,
            ),
            models.Event(
                title='"Enactus" Sosial Sahibkarlıq Müsabiqəsi',
                description=(
                    "Regionlarda qadınların məşğulluğunu artırmağa yönəlmiş sosial layihəmizlə "
                    "milli müsabiqədə iştirak edəcəyik. Layihənin idarə olunması və sosial media "
                    "tanıtımı üçün aktiv komanda üzvləri axtarırıq."
                ),
                category="Müsabiqələr",
                date="2027-02-22 14:00",
                location="Əsas korpus, Akt zalı",
                organizer="Enactus Qarabağ Universiteti",
                image_url=None,
            ),
            models.Event(
                title="Gənclər Forumu 2027 — Təşkilati Könüllülər",
                description=(
                    "Universitetlərarası Gənclər Forumunun təşkilində qonaqların qarşılanması, "
                    "qeydiyyat və koordinasiya işlərində dəstək olacaq məsuliyyətli və ünsiyyətcil "
                    "tələbələr axtarılır. Sonda rəsmi sertifikat təqdim olunacaq."
                ),
                category="Könüllülük",
                date="2027-03-05 09:30",
                location="Qarabağ Universiteti, Konfrans Mərkəzi",
                organizer="Tələbə Gənclər Təşkilatı",
                image_url=None,
            ),
            models.Event(
                title='"UI/UX Dizaynın Əsasları və Figma" Praktiki Workshop',
                description=(
                    "Sıfırdan mobil tətbiq interfeysi qurmağı öyrənmək istəyən tələbələr üçün "
                    "3 günlük praktiki təlim keçiriləcək. İştirakçılar sonda öz ilk portfolio "
                    "işlərini hazırlayacaqlar."
                ),
                category="Təlimlər və workshoplar",
                date="2027-03-12 15:00",
                location="İnnovasiya Mərkəzi, Otaq 204",
                organizer="Dizayn və Yaradıcılıq Klubu",
                image_url=None,
            ),
            models.Event(
                title='"Debat və Natiqlik Klubu"na yeni üzvlərin qəbulu',
                description=(
                    "Tənqidi düşüncə, arqumentasiya və auditoriya qarşısında sərbəst çıxış "
                    "bacarıqlarını inkişaf etdirmək istəyən bütün fakültə tələbələri klubumuzun "
                    "həftəlik görüşlərinə qoşula bilərlər."
                ),
                category="Tələbə klubları",
                date="2027-03-18 16:30",
                location="Tələbə Mərkəzi, Otaq 102",
                organizer="Debat və Natiqlik Klubu",
                image_url=None,
            ),
            models.Event(
                title='"Gələcəyin Texnologiyaları" Tələbə Elmi Konfransı',
                description=(
                    "Konfransın media işıqlandırılması, spikerlərlə əlaqə və video çəkilişlərin "
                    "montajı üçün yaradıcı tələbələrdən ibarət media komandası formalaşdırılır."
                ),
                category="Konfranslar",
                date="2027-04-02 11:00",
                location="Əsas korpus, Böyük Konfrans Zalı",
                organizer="Tələbə Elmi Cəmiyyəti",
                image_url=None,
            ),
            models.Event(
                title="Fakültələrarası Şahmat və Stolüstü Tennis Turniri",
                description=(
                    "Tələbələr arasında sağlam rəqabət və ünsiyyəti gücləndirmək məqsədilə "
                    "keçiriləcək turnirə fərdi və fakültə komandası şəklində qeydiyyat açıqdır."
                ),
                category="İdman tədbirləri",
                date="2027-04-10 13:00",
                location="Universitet İdman Kompleksi",
                organizer="Qarabağ Universiteti İdman Klubu",
                image_url=None,
            ),
            models.Event(
                title='"Bahar İncəsənət və Musiqi Axşamı"',
                description=(
                    "Universitet tələbələrinin rəsm əsərləri, əl işləri və musiqi nömrələrindən "
                    "ibarət yaradıcılıq sərgisi təşkil olunur. Öz istedadını nümayiş etdirmək "
                    "istəyən tələbələr müraciət edə bilər."
                ),
                category="Mədəniyyət tədbirləri",
                date="2027-04-24 18:00",
                location="Açıq Kampus Səhnəsi",
                organizer="Mədəniyyət və İncəsənət Mərkəzi",
                image_url=None,
            ),
        ]
        db.add_all(events)
        db.commit()
        return True
    finally:
        db.close()


if __name__ == "__main__":
    seeded = seed_database()
    if seeded:
        print("Verilənlər bazası ilkin Qarabağ Universiteti məlumatları ilə dolduruldu (bridge.db).")
    else:
        print("Verilənlər bazasında artıq məlumat mövcuddur, yenidən əlavə edilmədi.")
