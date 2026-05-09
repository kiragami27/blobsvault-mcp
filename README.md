# @blobsvault/mcp

MCP server for [BlobsVault](https://blobsvault.com) — 2FA infrastructure for AI agents.

## Installation

No install needed. Use with `npx`:

```json
{
  "mcpServers": {
    "blobsvault": {
      "command": "npx",
      "args": ["-y", "@blobsvault/mcp"],
      "env": {
        "BLOBSVAULT_API_KEY": "bv_live_your_key_here"
      }
    }
  }
}
```

Add this to your Claude Desktop config at:
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

## Tools

- **generate_otp** — Generate a TOTP code for an account (e.g. `GitHub:user@example.com`)
- **list_accounts** — List all accounts available for API access
- **get_usage** — Check your API usage for this month

## Get an API key

Sign up at [blobsvault.com](https://blobsvault.com), go to Developer → API Keys.
