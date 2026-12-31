"""
Safe demo data cleanup utility for FİFSSPACE.

Removes ONLY the demo/seed records defined in `seed.py` (demo @qu.edu.az users,
demo skills, demo events, and their associated event registrations), leaving any
real student accounts, admin accounts, and real listings intact.

Usage:
    python clean_demo.py
"""

import argparse
from sqlalchemy import func

import models
from cache import invalidate_all_public_cache
from database import Base, SessionLocal, engine
from seed import SEED_EVENTS, SEED_SKILLS, SEED_USERS


def clean_demo_data(wipe_all_content: bool = False) -> dict:
    """
    Safely delete demo rows seeded by `seed.py`.
    If `wipe_all_content=True`, deletes all non-admin users, skills, events, and registrations.
    """
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    deleted = {
        "event_registrations": 0,
        "skills": 0,
        "events": 0,
        "users": 0,
    }

    try:
        if wipe_all_content:
            deleted["event_registrations"] = db.query(models.EventRegistration).delete(
                synchronize_session=False
            )
            deleted["skills"] = db.query(models.Skill).delete(
                synchronize_session=False
            )
            deleted["events"] = db.query(models.Event).delete(
                synchronize_session=False
            )
            deleted["users"] = (
                db.query(models.User)
                .filter(models.User.is_admin.is_(False))
                .delete(synchronize_session=False)
            )
            db.commit()
        else:
            demo_emails = [u["email"].strip().lower() for u in SEED_USERS]
            demo_skill_titles = [s["title"] for s in SEED_SKILLS]
            demo_event_titles = [e["title"] for e in SEED_EVENTS]

            demo_users = (
                db.query(models.User)
                .filter(func.lower(models.User.email).in_(demo_emails))
                .all()
            )
            demo_user_ids = [u.id for u in demo_users]

            demo_events = (
                db.query(models.Event)
                .filter(models.Event.title.in_(demo_event_titles))
                .all()
            )
            demo_event_ids = [ev.id for ev in demo_events]

            # 1. Delete registrations linked to demo events or demo users
            if demo_event_ids or demo_user_ids:
                reg_query = db.query(models.EventRegistration)
                if demo_event_ids and demo_user_ids:
                    reg_query = reg_query.filter(
                        (models.EventRegistration.event_id.in_(demo_event_ids))
                        | (models.EventRegistration.user_id.in_(demo_user_ids))
                    )
                elif demo_event_ids:
                    reg_query = reg_query.filter(
                        models.EventRegistration.event_id.in_(demo_event_ids)
                    )
                else:
                    reg_query = reg_query.filter(
                        models.EventRegistration.user_id.in_(demo_user_ids)
                    )
                deleted["event_registrations"] = reg_query.delete(
                    synchronize_session=False
                )

            # 2. Delete demo skills (owned by demo users or matching exact seed titles)
            skill_filters = []
            if demo_user_ids:
                skill_filters.append(models.Skill.user_id.in_(demo_user_ids))
            if demo_skill_titles:
                skill_filters.append(models.Skill.title.in_(demo_skill_titles))

            if skill_filters:
                from sqlalchemy import or_

                deleted["skills"] = (
                    db.query(models.Skill)
                    .filter(or_(*skill_filters))
                    .delete(synchronize_session=False)
                )

            # 3. Delete demo events
            if demo_event_ids:
                deleted["events"] = (
                    db.query(models.Event)
                    .filter(models.Event.id.in_(demo_event_ids))
                    .delete(synchronize_session=False)
                )

            # 4. Delete demo users
            if demo_user_ids:
                deleted["users"] = (
                    db.query(models.User)
                    .filter(models.User.id.in_(demo_user_ids))
                    .delete(synchronize_session=False)
                )

            db.commit()

        remaining = {
            "users": db.query(models.User)
            .filter(models.User.is_admin.is_(False))
            .count(),
            "skills": db.query(models.Skill).count(),
            "events": db.query(models.Event).count(),
            "event_registrations": db.query(models.EventRegistration).count(),
        }
        invalidate_all_public_cache()
        return {"deleted": deleted, "remaining": remaining}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="FİFSSPACE verilənlər bazasından demo (seed) məlumatlarını təmizləyir."
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Bütün qeyri-admin istifadəçiləri, elanları və tədbirləri tam sıfırla.",
    )
    args = parser.parse_args()

    result = clean_demo_data(wipe_all_content=args.all)
    d = result["deleted"]
    r = result["remaining"]
    print(
        f"Demo təmizləmə tamamlandı | Silinən: "
        f"users={d['users']}, skills={d['skills']}, events={d['events']}, "
        f"registrations={d['event_registrations']} | "
        f"Qalan: users={r['users']}, skills={r['skills']}, "
        f"events={r['events']}, registrations={r['event_registrations']}"
    )
