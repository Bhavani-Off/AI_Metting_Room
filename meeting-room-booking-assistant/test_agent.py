
import asyncio

from client.mcp_client import MCPClient
from agent.agent import MeetingRoomAgent


async def main():

    mcp_client = MCPClient()

    try:

        # Step 1: Connect to MCP Server
        print("Connecting to MCP Server...")

        await mcp_client.connect()

        # Step 2: Create AI Agent
        print("\nCreating Groq AI Agent...")

        agent = MeetingRoomAgent(mcp_client)

        # Step 3: Send user request

# 1. rule

#         user_message = (
#     "I'm E101. Book Meeting Room 4 on "
#     "3 Dec 2026, 10:00 to 11:00, "
#     "for design review, with 3 people."
# )

    # 2 
#         user_message = (
#     "I'm E101. Book Meeting Room 1 on "
#     "5 Dec 2026, 10:00 to 11:00, "
#     "for design review, with 3 people."
# )


# 3

#         user_message = (
#     "I'm E101. Book Meeting Room 1 on "
#     "7 Dec 2026, 08:00 to 09:00, "
#     "for design review, with 3 people."
# )

# # 4
#         user_message = (
#     "I'm E101. Book Meeting Room 1 on "
#     "7 Dec 2026, 10:15 to 11:15, "
#     "for design review, with 3 people."
# )

# # 5
#         user_message = (
#     "I'm E101. Book Meeting Room 1 on "
#     "7 Dec 2026, 10:00 to 10:15, "
#     "for design review, with 3 people."
# )

# 6

#         user_message = (
#     "I'm E101. Book Meeting Room 1 on "
#     "7 Dec 2026, 10:00 to 13:30, "
#     "for design review, with 3 people."
# )


# # 7

#         user_message = (
#     "I'm E101. Book Everest on "
#     "7 Dec 2026, 10:00 to 11:00, "
#     "for project discussion, with 7 people."
# )

# 8

#         user_message = (
#     "I'm E102. Book Everest on "
#     "7 Dec 2026, 10:30 to 11:30, "
#     "for project discussion, with 3 people."
# )


# # 9

#         user_message = (
#     "I'm E102. Book Everest on "
#     "7 Dec 2026, 11:00 to 12:00, "
#     "for team meeting, with 3 people."
# )

#         user_message = (
#     "I'm E101. Book Everest on "
#     "4 Jan 2027, 10:00 to 11:00, "
#     "for project discussion, with 3 people."
# )

        # user_message = "Which rooms can hold 6 people with video call?"

#         user_message = (
#     "I'm E101. Book Everest on "
#     "11 Jan 2027, 10:00 to 11:00, "
#     "for design review, with 3 people."
# )
        
        

#         user_message = (
#     "I'm E103. Book Nilgiri on "
#     "11 Jan 2027, 10:30 to 11:30, "
#     "for project discussion, with 6 people."
# )


        user_message = (
    "I'm E102. Book Everest on "
    "01 Jan 2027, 3:00 PM to 4:00 PM, "
    "for team meeting, with 8 people."
)


#         user_message = (
#     "I'm E105. Please cancel my booking BK1001."
# )


        print("\nUser:", user_message)

        # Step 4: Run Agent
        print("\nAgent is processing...")

        response = await agent.run(user_message)

        # Step 5: Display response
        print("\nAgent Response:")
        print(response)

    except Exception as error:

        print("\nAgent Error:")
        print(type(error).__name__, error)

    finally:

        await mcp_client.close()


if __name__ == "__main__":
    asyncio.run(main())
