#!/usr/bin/env node
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
  type CallToolResult,
  type Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { createAgentQaMcpTools, McpToolInputError } from './index.js';

const SERVER_INSTRUCTIONS =
  'Agent QA exposes constrained QA handoff tools. Use read tools to inspect human-authored notes, then only mark status, append implementation notes, or link changed files. Never edit or delete human note text.';

export function createAgentQaMcpServer() {
  const server = new Server(
    {
      name: 'agent-qa',
      version: '0.1.0',
    },
    {
      capabilities: {
        tools: {},
      },
      instructions: SERVER_INSTRUCTIONS,
    },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: createAgentQaMcpTools().map(toMcpTool),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const tool = createAgentQaMcpTools().find((candidate) => candidate.name === request.params.name);
    if (!tool) {
      throw new McpError(ErrorCode.MethodNotFound, `Unknown Agent QA MCP tool "${request.params.name}".`);
    }

    try {
      const result = await tool.handler(request.params.arguments ?? {});
      return toToolResult(result);
    } catch (error) {
      if (error instanceof McpToolInputError) {
        throw new McpError(ErrorCode.InvalidParams, error.message);
      }

      throw error;
    }
  });

  return server;
}

export async function runStdioServer() {
  const server = createAgentQaMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

function toMcpTool(tool: ReturnType<typeof createAgentQaMcpTools>[number]): Tool {
  return {
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema as Tool['inputSchema'],
  };
}

function toToolResult(result: unknown): CallToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}

if (isDirectRun()) {
  runStdioServer().catch((error) => {
    console.error(error instanceof Error ? error.message : 'Agent QA MCP server failed.');
    process.exitCode = 1;
  });
}

function isDirectRun() {
  const entry = process.argv[1];
  return Boolean(entry && import.meta.url === pathToFileURL(resolve(entry)).href);
}
