
import json
import sys
from contextlib import AsyncExitStack

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

from config import BASE_DIR


# --------------------------------------------------
# MCP SERVER CONFIGURATION
# --------------------------------------------------

SERVER_SCRIPT = BASE_DIR / "server" / "mcp_server.py"

server_params = StdioServerParameters(
    command=sys.executable,
    args=["-m", "server.mcp_server"],
    cwd=str(BASE_DIR)
)


# --------------------------------------------------
# MCP CLIENT CLASS
# --------------------------------------------------

class MCPClient:

    def __init__(self):

        self.session = None
        self.exit_stack = None

    # --------------------------------------------------
    # CONNECT TO MCP SERVER
    # --------------------------------------------------

    async def connect(self):

        if self.session is not None:
            return

        self.exit_stack = AsyncExitStack()
        await self.exit_stack.__aenter__()

        try:

            # Start MCP server using STDIO.
            read_stream, write_stream = (
                await self.exit_stack.enter_async_context(
                    stdio_client(server_params)
                )
            )

            # Create MCP client session.
            self.session = await self.exit_stack.enter_async_context(
                ClientSession(read_stream, write_stream)
            )

            # Initialize MCP connection.
            await self.session.initialize()

            print("Connected to MCP Server successfully!")

        except Exception:

            await self.exit_stack.aclose()

            self.exit_stack = None
            self.session = None

            raise

    # --------------------------------------------------
    # GET AVAILABLE MCP TOOLS
    # --------------------------------------------------

    async def get_tools(self):

        if self.session is None:
            raise RuntimeError(
                "MCP Client is not connected. Call connect() first."
            )

        response = await self.session.list_tools()

        tools = []

        for tool in response.tools:

            tools.append({
                "type": "function",
                "function": {
                    "name": tool.name,
                    "description": tool.description or "",
                    "parameters": tool.inputSchema
                }
            })

        return tools

    # --------------------------------------------------
    # CALL MCP TOOL
    # --------------------------------------------------

    async def call_tool(self, tool_name, arguments):

        if self.session is None:
            raise RuntimeError(
                "MCP Client is not connected. Call connect() first."
            )

        result = await self.session.call_tool(
            tool_name,
            arguments=arguments
        )

        parsed_content = []

        # Prefer structured output when the MCP SDK provides it.
        structured_content = getattr(
            result,
            "structuredContent",
            None
        )

        if structured_content is not None:

            parsed_content.append(structured_content)

        else:

            # Otherwise read text content.
            for content in result.content:

                if content.type == "text":

                    try:
                        parsed = json.loads(content.text)
                        parsed_content.append(parsed)

                    except json.JSONDecodeError:
                        parsed_content.append(content.text)

        return {
            "isError": bool(result.isError),
            "content": parsed_content
        }

    # --------------------------------------------------
    # CLOSE MCP CONNECTION
    # --------------------------------------------------

    async def close(self):

        if self.exit_stack is not None:

            await self.exit_stack.aclose()

            self.exit_stack = None
            self.session = None

            print("MCP Client disconnected.")
