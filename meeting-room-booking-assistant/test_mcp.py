
import asyncio
import traceback

from client.mcp_client import MCPClient


async def main():

    client = MCPClient()

    try:

        print("Step 1: Connecting to MCP Server...")

        await client.connect()

        print("Step 2: Getting MCP tools...")

        tools = await client.get_tools()

        print("\nAvailable MCP Tools:")

        for tool in tools:
            print("-", tool["function"]["name"])

        print("\nStep 3: Testing list_rooms...")

        result = await client.call_tool(
            "list_rooms",
            {
                "min_capacity": 6,
                "required_facility": "Video Call"
            }
        )

        print("\nResult:")
        print(result)

    except Exception:

        print("\nFULL ERROR DETAILS:")
        traceback.print_exc()

    finally:

        print("\nClosing MCP Client...")
        await client.close()


if __name__ == "__main__":
    asyncio.run(main())
