# Meeting Room Booking Assistant – AI Agent

## 1. Project Overview

The Meeting Room Booking Assistant is an AI-powered application developed using Python, Groq AI, and the Model Context Protocol (MCP).

The application helps employees book meeting rooms, check room availability, view available rooms, and cancel their existing bookings through natural language conversations.

The AI agent understands the employee's request and selects the appropriate MCP tool to perform the required operation.

## 2. Project Objectives

- Automate meeting room booking.
- Check room availability before booking.
- Validate booking requests using business rules.
- Prevent overlapping bookings.
- Allow employees to cancel only their own bookings.
- Provide clear error messages when a request is rejected.

## 3. Technologies Used

- **Python** – Backend development
- **Groq AI** – AI model for understanding user requests
- **MCP (Model Context Protocol)** – Connects the AI agent with backend tools
- **FastMCP** – Creates the MCP server and tools
- **JSON** – Stores room and booking information
- **AsyncIO** – Handles asynchronous operations
- **python-dotenv** – Manages environment variables

## 4. Project Architecture

The application follows an AI Agent + MCP Server architecture.

### Application Flow

1. Employee enters a request in natural language.
2. Groq AI Agent understands the request.
3. The agent identifies the required MCP tool.
4. MCP Client sends the tool request to the MCP Server.
5. MCP Server executes the requested operation.
6. Business rules are validated.
7. Booking data is updated when the request is valid.
8. The result is returned to the AI Agent.
9. The agent provides a response to the employee.

## 5. Available MCP Tools

| Tool | Description |
|---|---|
| `list_rooms` | Lists meeting rooms based on capacity and facilities |
| `check_availability` | Checks whether a room is available for the requested date and time |
| `book_room` | Creates a new meeting room booking |
| `cancel_booking` | Cancels an existing booking after employee ownership validation |

## 6. Business Rules

The application validates every booking request using the following rules.

### Rule 1: Working Days and Hours

- Bookings are allowed Monday to Friday.
- Working hours are 09:00 AM to 07:00 PM.
- Weekend bookings are not allowed.

### Rule 2: Time Intervals and Duration

- Booking times must follow 30-minute intervals.
- Minimum booking duration is 30 minutes.
- Maximum booking duration is 3 hours.

### Rule 3: No Overlapping Bookings

- A room cannot have two bookings at the same time.
- Overlapping bookings are rejected.
- Back-to-back bookings are allowed.

### Rule 4: Room Capacity

- The number of attendees cannot exceed the room capacity.
- If the room capacity is insufficient, the booking is rejected.

### Rule 5: Booking Date Validation

- Booking dates must be in the future.
- Bookings are allowed only within the next 30 days.
- Dates beyond the 30-day limit are rejected.

### Rule 6: Booking Cancellation

- Only the employee who created the booking can cancel it.
- Other employees cannot cancel someone else's booking.

### Rule 7: Error Handling

Every rejected booking request should provide:
- `isError: true`
- A clear rejection reason.
- A suggested next step.

## 7. Project Folder Structure

```text
meeting-room-booking-assistant/
│
├── config.py
├── mcp_server.py
├── agent.py
├── test_agent.py
│
├── client/
│   └── mcp_client.py
│
├── data/
│   ├── room_data.json
│   └── booking_data.json
│
├── .env
├── .gitignore
└── README.md
```

## 8. Configuration

Create a `.env` file in the project root directory.

```env
GROQ_API_KEY=your_groq_api_key
```

The application uses the configured Groq model:

```python
GROQ_MODEL = "openai/gpt-oss-120b"
```

Keep your API key private. Do not upload your `.env` file to GitHub.

## 9. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone <your-repository-url>
```

### Step 2: Navigate to the Project

```bash
cd meeting-room-booking-assistant
```

### Step 3: Create a Virtual Environment

```bash
python -m venv venv
```

### Step 4: Activate the Virtual Environment

Windows PowerShell:

```bash
.\venv\Scripts\Activate
```

### Step 5: Install Dependencies

Install the required packages used by the project:

```bash
pip install -r requirements.txt
```

If a `requirements.txt` file is not available, install the packages required by your implementation, such as:

```bash
pip install mcp groq python-dotenv
```

## 10. Running the Application

Run the test application:

```bash
python test_agent.py
```

The application will:

1. Connect to the MCP Server.
2. Initialize the Groq AI Agent.
3. Accept the employee's natural language request.
4. Execute the required MCP tools.
5. Return the booking result.

## 11. Sample User Requests

### List Meeting Rooms

```text
Show me meeting rooms that can accommodate 6 people with video call facilities.
```

### Check Availability

```text
I'm E101. Check whether Everest is available on 7 December 2026 from 10:00 to 11:00 for 3 people.
```

### Book a Meeting Room

```text
I'm E101. Book Everest on 7 December 2026 from 10:00 to 11:00 for design review with 3 people.
```

### Cancel a Booking

```text
I'm E101. Please cancel my booking BK1006.
```

*Note: Use room names and booking IDs that actually exist in the project's JSON data files.*

## 12. Data Storage

The application uses JSON files for data storage.

- `room_data.json` stores meeting room details, capacity, and facilities.
- `booking_data.json` stores booking ID, employee ID, room ID, date, time, purpose, and attendee count.

When a booking is successful, the booking details are saved in `booking_data.json`.

## 13. Testing

The application can be tested using different booking scenarios.

| Test Case | Expected Result |
|---|---|
| Valid booking | Booking successful |
| Weekend booking | Rejected |
| Outside working hours | Rejected |
| Invalid 30-minute interval | Rejected |
| Duration below 30 minutes | Rejected |
| Duration above 3 hours | Rejected |
| Attendees exceed capacity | Rejected |
| Overlapping booking | Rejected |
| Back-to-back booking | Allowed |
| Booking beyond 30 days | Rejected |
| Unauthorized cancellation | Rejected |
| Booking owner cancellation | Successful |

## 14. Key Features

- Natural language interaction with an AI agent.
- MCP-based tool integration.
- Automated business rule validation.
- Room availability checking.
- Booking creation and cancellation.
- JSON-based data persistence.
- Error handling with clear rejection reasons.

## 15. Future Enhancements

- Add a web-based user interface.
- Integrate a database such as PostgreSQL or MySQL.
- Add employee authentication.
- Send booking confirmation emails.
- Add meeting room booking history.
- Implement a dedicated tool to find alternative available rooms.

## 16. Conclusion

The Meeting Room Booking Assistant demonstrates how AI agents can interact with backend systems using the Model Context Protocol.

By combining Groq AI, Python, and MCP tools, the application simplifies meeting room booking and ensures that requests follow predefined business rules.