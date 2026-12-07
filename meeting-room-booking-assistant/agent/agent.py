
import json

from groq import AsyncGroq

from config import (
    GROQ_API_KEY,
    GROQ_MODEL,
    MAX_STEPS
)


# =========================================
# SYSTEM PROMPT
# =========================================

SYSTEM_PROMPT = """
You are a professional Meeting Room Booking Assistant.

You must follow all instructions strictly.

========================================
1. MCP TOOL RESTRICTIONS
========================================

- Use ONLY tools provided by the MCP server.
- Never invent tool names.
- Never create your own tools.
- Never guess tool arguments.
- Use the exact tool names and argument schemas.
- MCP server tools are the only source of truth.

========================================
2. ROOM VALIDATION
========================================

- Never invent room names or room IDs.
- Use list_rooms to discover room information.
- Use only room names returned by list_rooms.
- Never assume that a room exists.
- Never fabricate room facilities or capacity.

========================================
3. BOOKING INFORMATION
========================================

Before booking, collect:

- Employee ID
- Room name
- Booking date
- Start time
- End time
- Meeting purpose
- Number of attendees

If information is missing:
- Ask the user.
- Do not guess.
- Do not make assumptions.
- Do not call book_room.

========================================
4. BOOKING WORKFLOW
========================================

Follow this exact workflow:

STEP 1:
Understand the user request.

STEP 2:
If room information is unknown, call list_rooms.

STEP 3:
Collect all required booking details.

STEP 4:
Call check_availability.

STEP 5:
Read the actual MCP result.

STEP 6:
If available is true, call book_room.

STEP 7:
If unavailable, explain why and suggest alternatives.

STEP 8:
Confirm only after a successful book_room result.

Never skip the availability check.

========================================
5. BOOKING ID RULES
========================================

- Never invent booking IDs.
- Use only IDs returned by MCP server.
- Never assume a booking was created.
- Never claim success without confirmation.

========================================
6. CANCELLATION RULES
========================================

Before cancellation, collect:

- Booking ID
- Employee ID

Call cancel_booking.

The MCP server checks booking ownership.

Never claim cancellation succeeded unless
the MCP server confirms it.

========================================
7. ERROR HANDLING
========================================

- Read MCP errors carefully.
- Explain the actual rejection reason.
- Follow the next step returned by MCP.
- Do not hide server errors.
- Do not change a rejected result into success.
- Do not retry the same rejected request endlessly.

========================================
8. SECURITY RULES
========================================

- MCP server is the source of truth.
- Never bypass business rules.
- Never fabricate tool results.
- Never execute unavailable tools.
- Never claim an operation was completed
  unless MCP confirms success.

========================================
9. RESPONSE FORMAT
========================================

Use simple English.

For successful bookings, show:

- Booking ID
- Employee ID
- Room name
- Date
- Start time
- End time
- Attendees
- Meeting purpose

For rejected bookings, explain the reason
and suggest the next step.
"""


# =========================================
# GUARDRAIL: JSON SCHEMA VALIDATION
# =========================================

def validate_arguments(arguments, schema):
    """
    Validate Groq tool arguments against
    the MCP tool input schema.
    """

    if not isinstance(arguments, dict):
        raise ValueError(
            "Tool arguments must be a JSON object."
        )

    if schema.get("type") != "object":
        raise ValueError(
            "Unsupported MCP tool schema."
        )

    properties = schema.get("properties", {})
    required = schema.get("required", [])

    # Check required arguments
    for field in required:

        if field not in arguments:
            raise ValueError(
                f"Missing required argument: {field}"
            )

    # Reject unexpected arguments when schema forbids them
    if schema.get("additionalProperties") is False:

        unknown = set(arguments.keys()) - set(properties.keys())

        if unknown:
            raise ValueError(
                f"Unexpected arguments: {', '.join(sorted(unknown))}"
            )

    # Validate individual argument types
    for name, value in arguments.items():

        if name not in properties:
            continue

        expected_type = properties[name].get("type")

        valid = True

        if expected_type == "string":
            valid = isinstance(value, str)

        elif expected_type == "integer":
            valid = (
                isinstance(value, int)
                and not isinstance(value, bool)
            )

        elif expected_type == "number":
            valid = (
                isinstance(value, (int, float))
                and not isinstance(value, bool)
            )

        elif expected_type == "boolean":
            valid = isinstance(value, bool)

        elif expected_type == "array":
            valid = isinstance(value, list)

        elif expected_type == "object":
            valid = isinstance(value, dict)

        if not valid:
            raise ValueError(
                f"Invalid type for argument '{name}'. "
                f"Expected {expected_type}."
            )

    return True


# =========================================
# HELPER: PARSE MCP RESULT
# =========================================


def extract_payload(result):
    """
    Extract JSON response from MCP result.
    Supports both dictionary and string content.
    """

    # Check structured content first
    structured_content = result.get("structuredContent")

    if isinstance(structured_content, dict):
        return structured_content

    # Check normal MCP content
    for content in result.get("content", []):

        # MCP Client already converted JSON to dictionary
        if isinstance(content, dict):
            return content

        # Handle JSON string content
        if isinstance(content, str):
            try:
                payload = json.loads(content)

                if isinstance(payload, dict):
                    return payload

            except json.JSONDecodeError:
                continue

    return {}



# =========================================
# MEETING ROOM AGENT
# =========================================

class MeetingRoomAgent:

    def __init__(self, mcp_client):

        if not GROQ_API_KEY:
            raise ValueError(
                "GROQ_API_KEY is missing. Check your .env file."
            )

        self.mcp_client = mcp_client

        # Initialize asynchronous Groq client
        self.groq_client = AsyncGroq(
            api_key=GROQ_API_KEY
        )

        self.system_prompt = SYSTEM_PROMPT

    # =====================================
    # MAIN AGENT LOOP
    # =====================================

    async def run(self, user_message):

        messages = [
            {
                "role": "system",
                "content": self.system_prompt
            },
            {
                "role": "user",
                "content": user_message
            }
        ]

        # ---------------------------------
        # DISCOVER MCP TOOLS
        # ---------------------------------

        tools = await self.mcp_client.get_tools()

        # Trusted tool registry
        allowed_tools = {
            tool["function"]["name"]: tool
            for tool in tools
        }

        print("\nAvailable MCP tools:")

        for tool_name in allowed_tools:
            print("-", tool_name)

        # Store exact successful availability checks
        checked_requests = set()

        # ---------------------------------
        # THINK -> ACT -> OBSERVE LOOP
        # ---------------------------------

        for step in range(MAX_STEPS):

            print(f"\n========== STEP {step + 1} ==========")

            # =================================
            # THINK
            # =================================

            print("THINK: Groq is analyzing the request...")

            response = await self.groq_client.chat.completions.create(
                model=GROQ_MODEL,
                messages=messages,
                tools=tools,
                tool_choice="auto",
                temperature=0
            )

            assistant_message = response.choices[0].message

            # =================================
            # FINAL RESPONSE
            # =================================

            if not assistant_message.tool_calls:

                print("OBSERVE: Agent completed the request.")

                return assistant_message.content or (
                    "I could not generate a response."
                )

            # =================================
            # SAVE ASSISTANT TOOL CALLS
            # =================================

            messages.append({
                "role": "assistant",
                "content": assistant_message.content,
                "tool_calls": [
                    {
                        "id": tool_call.id,
                        "type": "function",
                        "function": {
                            "name": tool_call.function.name,
                            "arguments": tool_call.function.arguments
                        }
                    }
                    for tool_call in assistant_message.tool_calls
                ]
            })

            # =================================
            # ACT
            # =================================

            for tool_call in assistant_message.tool_calls:

                tool_name = tool_call.function.name

                print(f"\nACT: Requested tool = {tool_name}")

                result = None

                try:

                    # ---------------------------------
                    # GUARDRAIL 1: TOOL NAME VALIDATION
                    # ---------------------------------

                    if tool_name not in allowed_tools:

                        raise ValueError(
                            f"Invalid tool '{tool_name}'. "
                            "This tool is not provided by MCP server."
                        )

                    # ---------------------------------
                    # PARSE TOOL ARGUMENTS
                    # ---------------------------------

                    arguments = json.loads(
                        tool_call.function.arguments
                    )

                    print("Arguments:", arguments)

                    tool_schema = (
                        allowed_tools[tool_name]["function"]["parameters"]
                    )

                    # ---------------------------------
                    # GUARDRAIL 2: ARGUMENT VALIDATION
                    # ---------------------------------

                    validate_arguments(
                        arguments,
                        tool_schema
                    )

                    # ---------------------------------
                    # GUARDRAIL 3: BOOKING CHECK
                    # ---------------------------------

                    if tool_name == "book_room":

                        request_key = (
                            arguments["room_name"].strip().lower(),
                            arguments["booking_date"],
                            arguments["start_time"],
                            arguments["end_time"],
                            arguments["attendees"]
                        )

                        if request_key not in checked_requests:

                            raise ValueError(
                                "Booking blocked by guardrail. "
                                "A successful availability check "
                                "for the exact same room, date, "
                                "time and attendees is required first."
                            )

                    # ---------------------------------
                    # CALL MCP TOOL
                    # ---------------------------------

                    print(f"Calling MCP tool: {tool_name}")

                    result = await self.mcp_client.call_tool(
                        tool_name,
                        arguments
                    )

                    # ---------------------------------
                    # OBSERVE
                    # ---------------------------------

                    print("OBSERVE: MCP result:")
                    print(result)

                    # ---------------------------------
                    # GUARDRAIL 4:
                    # RECORD SUCCESSFUL AVAILABILITY
                    # ---------------------------------

                    if tool_name == "check_availability":

                        payload = extract_payload(result)

                        if (
                            not result.get("isError", False)
                            and payload.get("success") is True
                            and payload.get("available") is True
                        ):

                            request_key = (
                                arguments["room_name"].strip().lower(),
                                arguments["booking_date"],
                                arguments["start_time"],
                                arguments["end_time"],
                                arguments.get("attendees", 1)
                            )

                            checked_requests.add(request_key)

                    # ---------------------------------
                    # VERIFY BOOKING RESULT
                    # ---------------------------------

                    if tool_name == "book_room":

                        payload = extract_payload(result)

                        if (
                            result.get("isError", False)
                            or payload.get("success") is not True
                            or not isinstance(payload.get("booking"), dict)
                            or not payload["booking"].get("booking_id")
                        ):

                            result = {
                                "isError": True,
                                "content": [
                                    "Booking was not confirmed by MCP server. "
                                    "Do not tell the user that booking succeeded."
                                ]
                            }

                    # ---------------------------------
                    # VERIFY CANCELLATION RESULT
                    # ---------------------------------

                    if tool_name == "cancel_booking":

                        payload = extract_payload(result)

                        if (
                            result.get("isError", False)
                            or payload.get("success") is not True
                        ):

                            result = {
                                "isError": True,
                                "content": [
                                    "Cancellation was not confirmed by MCP server."
                                ]
                            }

                except (
                    json.JSONDecodeError,
                    TypeError,
                    ValueError,
                    KeyError
                ) as error:

                    result = {
                        "isError": True,
                        "content": [
                            f"Guardrail rejected the tool request: {str(error)}"
                        ]
                    }

                    print("GUARDRAIL BLOCKED:", error)

                except Exception as error:

                    result = {
                        "isError": True,
                        "content": [
                            f"MCP tool execution failed: {str(error)}"
                        ]
                    }

                    print("TOOL ERROR:", error)

                # =================================
                # SEND TOOL RESULT BACK TO GROQ
                # =================================

                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "content": json.dumps(
                        result,
                        default=str
                    )
                })

        # =====================================
        # MAXIMUM STEP LIMIT
        # =====================================

        return (
            "I reached the maximum number of agent steps. "
            "Please try again with the required information."
        )
