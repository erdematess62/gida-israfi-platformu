from sqlalchemy import select
from .models import Category

DEFAULT_CATEGORIES = ["Ekmek ve fırın ürünleri", "Pastane ürünleri", "Sebze ve meyveler", "Hazır yemekler", "Çorbalar",
                      "Et ve tavuk ürünleri", "İçecekler", "Bebek mamaları", "Diğer uygun ürünler"]

def seed_categories(db):
    if db.scalar(select(Category.id).limit(1)) is None:
        db.add_all([Category(name=n) for n in DEFAULT_CATEGORIES]); db.commit()
