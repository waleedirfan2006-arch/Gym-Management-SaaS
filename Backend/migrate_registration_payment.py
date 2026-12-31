
from sqlalchemy import text
from database import engine

with engine.begin() as connection:

    connection.execute(text("""
        ALTER TABLE registrations
        ADD COLUMN IF NOT EXISTS payment_method
        VARCHAR(20) NOT NULL DEFAULT 'cash'
    """))

    connection.execute(text("""
        ALTER TABLE registrations
        ADD COLUMN IF NOT EXISTS payment_screenshot_url
        VARCHAR(255)
    """))

print("Registration payment columns updated successfully.")
