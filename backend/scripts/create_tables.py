# backend/scripts/create_tables.py

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.db.session import engine
from app.db.base import Base

from app.models.orm.item import Item
from app.models.orm.inspection import Inspection
from app.models.orm.user import User
from app.models.orm.supplier import Supplier
from app.models.orm.settings import SystemSettings   # ← new

def create_tables():
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✅ Done. Tables created:")
    for table in Base.metadata.sorted_tables:
        print(f"  • {table.name}")

if __name__ == "__main__":
    create_tables()