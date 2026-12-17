from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from . import config

kw = {"connect_args": {"check_same_thread": False}} if config.DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(config.DATABASE_URL, **kw)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def add_missing_columns():
    """Geliştirme (SQLite): create_all var olan tabloya yeni sütun eklemez; eksikleri ekler. PostgreSQL'de Alembic kullanılır."""
    from sqlalchemy import inspect, text
    insp = inspect(engine)
    with engine.begin() as c:
        for t in Base.metadata.sorted_tables:
            if not insp.has_table(t.name): continue
            have = {x["name"] for x in insp.get_columns(t.name)}
            for col in t.columns:
                if col.name in have: continue
                typ = col.type.compile(engine.dialect)
                dflt = ""
                if not col.nullable:
                    dflt = " DEFAULT " + ("0" if "BOOL" in typ.upper() or "INT" in typ.upper() else "'[]'" if "JSON" in typ.upper() else "''")
                c.execute(text(f'ALTER TABLE {t.name} ADD COLUMN {col.name} {typ}{dflt}'))
