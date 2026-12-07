
import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from config import BOOKING_DATA_FILE
from client.mcp_client import MCPClient
from agent.agent import MeetingRoomAgent


# =========================================
# REQUEST MODELS
# =========================================

class BookingRequest(BaseModel):
    employee_id: str = Field(min_length=1)
    room_name: str = Field(min_length=1)
    booking_date: str
    start_time: str
    end_time: str
    purpose: str = Field(min_length=1)
    attendees: int = Field(ge=1)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    employee_id: str = Field(min_length=1)


class CancelRequest(BaseModel):
    employee_id: str = Field(min_length=1)


# =========================================
# BOOKING DATA HELPER
# =========================================

def read_booking_data():

    if not BOOKING_DATA_FILE.exists():
        return []

    with open(
        BOOKING_DATA_FILE,
        "r",
        encoding="utf-8"
    ) as file:

        data = json.load(file)

    return data.get("bookings", [])


# =========================================
# MCP RESULT HELPER
# =========================================

def extract_payload(result):
    """Extract JSON payload from MCP tool result."""

    if not isinstance(result, dict):
        return {}

    structured = result.get("structuredContent")

    if isinstance(structured, dict):
        return structured

    for item in result.get("content", []):

        if isinstance(item, dict):

            item_text = item.get("text")

            if item_text:

                try:
                    return json.loads(item_text)
                except json.JSONDecodeError:
                    pass

            return item

        if isinstance(item, str):

            try:
                return json.loads(item)
            except json.JSONDecodeError:
                continue

        item_text = getattr(item, "text", None)

        if item_text:

            try:
                return json.loads(item_text)
            except json.JSONDecodeError:
                continue

    return result


# =========================================
# APPLICATION LIFECYCLE
# =========================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    print("Connecting to MCP Server...")

    mcp_client = MCPClient()

    await mcp_client.connect()

    print("MCP Server connected successfully!")

    agent = MeetingRoomAgent(mcp_client)

    app.state.mcp_client = mcp_client
    app.state.agent = agent

    yield

    print("Closing MCP connection...")

    await mcp_client.close()

    print("MCP connection closed!")


# =========================================
# FASTAPI APPLICATION
# =========================================

app = FastAPI(
    title="Meeting Room Booking Assistant",
    description="AI Agent with MCP and Groq",
    version="1.0.0",
    lifespan=lifespan
)


# =========================================
# CORS CONFIGURATION
# =========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# =========================================
# HOME API
# =========================================

@app.get("/")
async def home():

    return {
        "message": "Meeting Room Booking Assistant API",
        "status": "Running"
    }


# =========================================
# GET ALL ROOMS
# =========================================

@app.get("/rooms")
async def get_rooms():

    try:

        mcp_client = app.state.mcp_client

        result = await mcp_client.call_tool(
            "list_rooms",
            {}
        )

        payload = extract_payload(result)

        if (
            isinstance(result, dict)
            and result.get("isError", False)
        ):

            raise HTTPException(
                status_code=400,
                detail=payload
            )

        return payload

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================
# GET ALL BOOKINGS
# =========================================

@app.get("/bookings")
async def get_all_bookings():

    try:

        bookings = read_booking_data()

        return {
            "success": True,
            "count": len(bookings),
            "bookings": bookings
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================
# GET BOOKINGS BY EMPLOYEE
# =========================================

@app.get("/bookings/{employee_id}")
async def get_bookings(employee_id: str):

    try:

        bookings = read_booking_data()

        employee_bookings = [
            booking
            for booking in bookings
            if booking.get("employee_id", "").lower()
            == employee_id.lower()
        ]

        return {
            "success": True,
            "count": len(employee_bookings),
            "bookings": employee_bookings
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================
# CREATE BOOKING
# =========================================

@app.post("/bookings")
async def create_booking(request: BookingRequest):

    try:

        agent = app.state.agent

        message = f"""
The employee ID for this request is {request.employee_id}.

Book the following meeting room:

Employee ID: {request.employee_id}
Room name: {request.room_name}
Booking date: {request.booking_date}
Start time: {request.start_time}
End time: {request.end_time}
Meeting purpose: {request.purpose}
Number of attendees: {request.attendees}

IMPORTANT:
- Use the supplied employee ID.
- Do not ask for employee ID again.
- Follow all booking rules.
- Check availability before calling book_room.
- Do not confirm a booking unless the booking tool succeeds.
"""

        response = await agent.run(message)

        return {
            "success": True,
            "employee_id": request.employee_id,
            "message": response
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================
# CANCEL BOOKING
# =========================================

@app.delete("/bookings/{booking_id}")
async def cancel_booking(
    booking_id: str,
    request: CancelRequest
):

    try:

        mcp_client = app.state.mcp_client

        result = await mcp_client.call_tool(
            "cancel_booking",
            {
                "booking_id": booking_id,
                "employee_id": request.employee_id
            }
        )

        payload = extract_payload(result)

        if (
            isinstance(result, dict)
            and result.get("isError", False)
        ):

            raise HTTPException(
                status_code=400,
                detail=payload
            )

        if (
            not isinstance(payload, dict)
            or payload.get("success") is not True
        ):

            raise HTTPException(
                status_code=400,
                detail=payload
            )

        return payload

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================
# AI CHAT API
# =========================================

@app.post("/chat")
async def chat(request: ChatRequest):

    try:

        agent = app.state.agent

        print("\n========== CHAT REQUEST ==========")
        print("Employee ID:", request.employee_id)
        print("Message:", request.message)

        message = f"""
The employee ID for this request is {request.employee_id}.

IMPORTANT INSTRUCTIONS:
- Use employee ID {request.employee_id} for booking.
- Use employee ID {request.employee_id} for cancellation.
- Never ask the user for employee ID again.
- Follow all meeting room business rules.
- Check room availability before booking.
- Never confirm a booking unless the booking tool succeeds.
- Use actual room data from MCP tools.

User request:
{request.message}
"""

        response = await agent.run(message)

        print("AI Response:", response)
        print("==================================\n")

        return {
            "success": True,
            "employee_id": request.employee_id,
            "response": response
        }

    except Exception as error:

        print("Chat API Error:", str(error))

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
