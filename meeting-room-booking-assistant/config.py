
import os
from pathlib import Path
from datetime import date
from dotenv import load_dotenv

# -------------------------------------------------
# PROJECT ROOT
# -------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent

# Load environment variables
load_dotenv(BASE_DIR / ".env")


# -------------------------------------------------
# GROQ CONFIGURATION
# -------------------------------------------------

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

GROQ_MODEL = "openai/gpt-oss-120b"


# -------------------------------------------------
# JSON FILE PATHS
# -------------------------------------------------

ROOM_DATA_FILE = BASE_DIR / "data" / "room_data.json"

BOOKING_DATA_FILE = BASE_DIR / "data" / "booking_data.json"


# -------------------------------------------------
# BOOKING CONFIGURATION
# -------------------------------------------------

def get_today():
    """Return the current date whenever called."""
    return date.today()


MAX_BOOKING_DAYS = 30

MAX_STEPS = 8
