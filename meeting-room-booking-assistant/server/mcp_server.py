
import json
from datetime import datetime, timedelta
from pathlib import Path

from mcp.server.fastmcp import FastMCP

from config import (
    ROOM_DATA_FILE,
    BOOKING_DATA_FILE,
    get_today,
    MAX_BOOKING_DAYS
)


# -------------------------------------------------
# CREATE MCP SERVER
# -------------------------------------------------

mcp = FastMCP("Meeting Room Booking Server")


# -------------------------------------------------
# JSON HELPER FUNCTIONS
# -------------------------------------------------

def read_json(file_path: Path):

    if not file_path.exists():
        return {}

    with open(file_path, "r", encoding="utf-8") as file:
        return json.load(file)


def write_json(file_path: Path, data):

    file_path.parent.mkdir(parents=True, exist_ok=True)

    with open(file_path, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=4)


def get_rooms():

    data = read_json(ROOM_DATA_FILE)

    return data.get("rooms", [])


def get_bookings():

    data = read_json(BOOKING_DATA_FILE)

    return data.get("bookings", [])


def save_bookings(bookings):

    write_json(
        BOOKING_DATA_FILE,
        {"bookings": bookings}
    )


# -------------------------------------------------
# ERROR HANDLING
# -------------------------------------------------

def reject(reason, next_step):

    error_response = {
        "isError": True,
        "reason": reason,
        "next_step": next_step
    }

    raise ValueError(json.dumps(error_response))


# -------------------------------------------------
# ROOM HELPER
# -------------------------------------------------

def find_room(room_name):

    for room in get_rooms():

        if room["room_name"].lower() == room_name.lower():
            return room

    reject(
        f"Room '{room_name}' was not found.",
        "Use list_rooms to see the available rooms."
    )


# -------------------------------------------------
# DATE VALIDATION
# -------------------------------------------------

def validate_booking_date(booking_date):

    try:

        requested_date = datetime.strptime(
            booking_date,
            "%Y-%m-%d"
        ).date()

    except (ValueError, TypeError):

        reject(
            "Invalid date format.",
            "Use YYYY-MM-DD format, for example 2026-12-07."
        )

    # Get current date dynamically
    today = get_today()

    # Booking must be in the future
    if requested_date <= today:

        reject(
            "Booking date must be in the future.",
            f"Choose a date after {today}."
        )

    # Maximum booking date
    maximum_date = today + timedelta(
        days=MAX_BOOKING_DAYS
    )

    if requested_date > maximum_date:

        reject(
            f"Booking date cannot be more than {MAX_BOOKING_DAYS} days ahead.",
            f"Choose a date between {today} and {maximum_date}."
        )

    # Monday to Friday only
    if requested_date.weekday() >= 5:

        reject(
            "Bookings are allowed only Monday to Friday.",
            "Choose a weekday."
        )

    return requested_date


# -------------------------------------------------
# TIME VALIDATION
# -------------------------------------------------

def validate_time(start_time, end_time):

    try:

        start = datetime.strptime(
            start_time,
            "%H:%M"
        ).time()

        end = datetime.strptime(
            end_time,
            "%H:%M"
        ).time()

    except (ValueError, TypeError):

        reject(
            "Invalid time format.",
            "Use HH:MM format, for example 10:00."
        )

    # 30-minute intervals
    if start.minute not in (0, 30) or end.minute not in (0, 30):

        reject(
            "Booking times must use 30-minute intervals.",
            "Choose times such as 09:00, 09:30, 10:00."
        )

    # End time must be after start time
    if start >= end:

        reject(
            "End time must be after start time.",
            "Provide a valid start and end time."
        )

    # Working hours: 09:00 to 19:00
    working_start = datetime.strptime(
        "09:00",
        "%H:%M"
    ).time()

    working_end = datetime.strptime(
        "19:00",
        "%H:%M"
    ).time()

    if start < working_start:

        reject(
            "Bookings cannot start before 09:00.",
            "Choose a start time from 09:00 onward."
        )

    if end > working_end:

        reject(
            "Bookings cannot end after 19:00.",
            "Choose an end time no later than 19:00."
        )

    # Calculate duration
    start_dt = datetime.combine(
        datetime.today(),
        start
    )

    end_dt = datetime.combine(
        datetime.today(),
        end
    )

    duration = (
        end_dt - start_dt
    ).total_seconds() / 60

    # Minimum 30 minutes
    if duration < 30:

        reject(
            "Minimum booking duration is 30 minutes.",
            "Choose a duration of at least 30 minutes."
        )

    # Maximum 3 hours
    if duration > 180:

        reject(
            "Maximum booking duration is 3 hours.",
            "Choose a duration of 3 hours or less."
        )

    return start, end


# -------------------------------------------------
# ATTENDEE VALIDATION
# -------------------------------------------------

def validate_attendees(attendees, room):

    if (
        not isinstance(attendees, int)
        or isinstance(attendees, bool)
        or attendees < 1
    ):

        reject(
            "Attendees must be a positive whole number.",
            "Provide a valid attendee count."
        )

    if attendees > room["capacity"]:

        reject(
            f"{room['room_name']} capacity is {room['capacity']}, "
            f"but {attendees} attendees were requested.",
            "Choose a room with sufficient capacity."
        )


# -------------------------------------------------
# ROOM CONFLICT VALIDATION
# -------------------------------------------------

def check_room_conflict(
    room_id,
    booking_date,
    start_time,
    end_time
):

    bookings = get_bookings()

    for booking in bookings:

        if (
            booking["room_id"] == room_id
            and booking["date"] == booking_date
        ):

            existing_start = booking["start_time"]
            existing_end = booking["end_time"]

            # Back-to-back bookings are allowed.
            # Overlapping bookings are rejected.
            overlap = (
                start_time < existing_end
                and end_time > existing_start
            )

            if overlap:
                return booking

    return None


# -------------------------------------------------
# COMMON BOOKING VALIDATION
# -------------------------------------------------

def validate_room_request(
    room_name,
    booking_date,
    start_time,
    end_time,
    attendees
):

    room = find_room(room_name)

    validate_booking_date(booking_date)

    validate_time(
        start_time,
        end_time
    )

    validate_attendees(
        attendees,
        room
    )

    conflict = check_room_conflict(
        room["room_id"],
        booking_date,
        start_time,
        end_time
    )

    if conflict:

        reject(
            f"{room_name} is busy from "
            f"{conflict['start_time']} to {conflict['end_time']}.",

            "Try another time or use list_rooms to find another suitable room."
        )

    return room


# -------------------------------------------------
# TOOL 1: LIST ROOMS
# -------------------------------------------------

@mcp.tool()
def list_rooms(
    min_capacity: int = 1,
    required_facility: str = ""
):
    """
    List rooms based on minimum capacity and required facility.
    """

    if (
        not isinstance(min_capacity, int)
        or isinstance(min_capacity, bool)
        or min_capacity < 1
    ):

        reject(
            "Minimum capacity must be a positive integer.",
            "Provide a valid minimum capacity."
        )

    rooms = get_rooms()

    filtered_rooms = []

    for room in rooms:

        if room["capacity"] < min_capacity:
            continue

        facilities = [
            facility.lower()
            for facility in room.get("facilities", [])
        ]

        if (
            required_facility
            and required_facility.lower() not in facilities
        ):
            continue

        filtered_rooms.append(room)

    return {
        "success": True,
        "count": len(filtered_rooms),
        "rooms": filtered_rooms
    }


# -------------------------------------------------
# TOOL 2: CHECK AVAILABILITY
# -------------------------------------------------

@mcp.tool()
def check_availability(
    room_name: str,
    booking_date: str,
    start_time: str,
    end_time: str,
    attendees: int = 1
):
    """
    Check whether a room is available for the requested date and time.
    """

    room = validate_room_request(
        room_name,
        booking_date,
        start_time,
        end_time,
        attendees
    )

    return {
        "success": True,
        "available": True,
        "message": f"{room_name} is available.",
        "room": room,
        "date": booking_date,
        "start_time": start_time,
        "end_time": end_time,
        "attendees": attendees
    }


# -------------------------------------------------
# TOOL 3: BOOK ROOM
# -------------------------------------------------

@mcp.tool()
def book_room(
    employee_id: str,
    room_name: str,
    booking_date: str,
    start_time: str,
    end_time: str,
    purpose: str,
    attendees: int
):
    """
    Book a meeting room for an employee.
    """

    if (
        not isinstance(employee_id, str)
        or not employee_id.strip()
    ):

        reject(
            "Employee ID is required.",
            "Provide your employee ID."
        )

    if (
        not isinstance(purpose, str)
        or not purpose.strip()
    ):

        reject(
            "Booking purpose is required.",
            "Provide the meeting purpose."
        )

    room = validate_room_request(
        room_name,
        booking_date,
        start_time,
        end_time,
        attendees
    )

    bookings = get_bookings()

    # Generate next booking ID
    max_number = 1000

    for booking in bookings:

        booking_id = booking.get("booking_id", "")

        if booking_id.startswith("BK"):

            try:

                number = int(booking_id[2:])

                max_number = max(
                    max_number,
                    number
                )

            except ValueError:
                pass

    new_booking_id = f"BK{max_number + 1}"

    new_booking = {
        "booking_id": new_booking_id,
        "employee_id": employee_id.strip(),
        "room_id": room["room_id"],
        "room_name": room["room_name"],
        "date": booking_date,
        "start_time": start_time,
        "end_time": end_time,
        "purpose": purpose.strip(),
        "attendees": attendees
    }

    bookings.append(new_booking)

    save_bookings(bookings)

    return {
        "success": True,
        "message": "Room booked successfully.",
        "booking": new_booking
    }


# -------------------------------------------------
# TOOL 4: CANCEL BOOKING
# -------------------------------------------------

@mcp.tool()
def cancel_booking(
    booking_id: str,
    employee_id: str
):
    """
    Cancel a booking only if the requesting employee owns it.
    """

    if (
        not isinstance(booking_id, str)
        or not booking_id.strip()
        or not isinstance(employee_id, str)
        or not employee_id.strip()
    ):

        reject(
            "Booking ID and employee ID are required.",
            "Provide both booking ID and employee ID."
        )

    bookings = get_bookings()

    target_booking = None

    for booking in bookings:

        if booking["booking_id"].lower() == booking_id.strip().lower():

            target_booking = booking

            break

    if not target_booking:

        reject(
            f"Booking {booking_id} was not found.",
            "Check the booking ID and try again."
        )

    # Verify booking owner
    if (
        target_booking["employee_id"].lower()
        != employee_id.strip().lower()
    ):

        reject(
            "You are not authorized to cancel this booking.",
            "Only the employee who created the booking can cancel it."
        )

    bookings.remove(target_booking)

    save_bookings(bookings)

    return {
        "success": True,
        "message": f"Booking {booking_id} cancelled successfully.",
        "cancelled_booking": target_booking
    }


# -------------------------------------------------
# START MCP SERVER
# -------------------------------------------------

if __name__ == "__main__":

    mcp.run(transport="stdio")
