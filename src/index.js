#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import fetch from 'node-fetch';

const API_KEY = process.env.BLOBSVAULT_API_KEY;
const BASE_URL = process.env.BLOBSVAULT_API_URL || 'https://blobsvault.com/api/v1';

if (!API_KEY) {
  console.error('Error: BLOBSVAULT_API_KEY environment variable is required');
  process.exit(1);
}

const server = new Server(
  { name: 'blobsvault', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'generate_otp',
      description: 'Generate a TOTP 2FA code for a specific account stored in BlobsVault',
      inputSchema: {
        type: 'object',
        properties: {
          account: {
            type: 'string',
            description: "Account in format 'Issuer:AccountName' e.g. 'GitHub:user@example.com'"
          }
        },
        required: ['account']
      }
    },
    {
      name: 'list_accounts',
      description: 'List all 2FA accounts available for OTP generation',
      inputSchema: { type: 'object', properties: {} }
    },
    {
      name: 'get_usage',
      description: 'Get current API usage stats',
      inputSchema: { type: 'object', properties: {} }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  const headers = {
    'Authorization': 'Bearer ' + API_KEY,
    'Content-Type': 'application/json'
  };

  try {
    if (name === 'generate_otp') {
      const isTeam = API_KEY.startsWith('bv_team_');
      const endpoint = isTeam ? '/team/otp/generate' : '/otp/generate';
      const res = await fetch(BASE_URL + endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ account: args.account })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate OTP');
      return {
        content: [{
          type: 'text',
          text: 'OTP for ' + data.issuer + ' (' + data.account + '): ' + data.code + '\nExpires in: ' + data.expires_in + ' seconds'
        }]
      };
    }

    if (name === 'list_accounts') {
      const res = await fetch(BASE_URL + '/vault/api-items', { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to list accounts');
      const items = data.items || [];
      const list = items.map(function(i) { return '- ' + i.issuer + ':' + i.account_name; }).join('\n');
      return {
        content: [{
          type: 'text',
          text: items.length > 0
            ? 'Found ' + items.length + ' accounts:\n' + list
            : 'No accounts found. Add accounts to your API vault first.'
        }]
      };
    }

    if (name === 'get_usage') {
      const usageUrl = BASE_URL.replace('/v1', '') + '/developer/usage';
      const res = await fetch(usageUrl, { headers: { 'Authorization': 'Bearer ' + API_KEY } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to get usage');
      return {
        content: [{
          type: 'text',
          text: 'API Usage:\n- Plan: ' + data.plan + '\n- Calls this month: ' + data.calls_this_month + ' / ' + data.calls_limit + '\n- Resets: ' + new Date(data.resets_at).toLocaleDateString()
        }]
      };
    }

    throw new Error('Unknown tool: ' + name);
  } catch (err) {
    return {
      content: [{ type: 'text', text: 'Error: ' + err.message }],
      isError: true
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
