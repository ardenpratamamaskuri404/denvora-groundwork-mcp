import { describe, it, expect } from 'vitest';
import { createGroundworkServer } from '../../src/server.js';

describe('Server Initialization and Tool Registration (src/server.ts)', () => {
  it('creates an McpServer instance with all 12 expected tools registered', () => {
    const server = createGroundworkServer() as any;
    expect(server).toBeDefined();
    expect(server.server).toBeDefined();

    const registeredToolNames = Object.keys(server._registeredTools);

    const expectedTools = [
      'groundwork_status',
      'verify_package',
      'verify_symbol',
      'suggest_symbol',
      'scan_vulnerabilities',
      'verify_installed',
      'verify_project',
      'plan_brainstorm',
      'plan_template',
      'plan_check',
      'plan_next_slice',
      'plan_mode',
    ];

    for (const expected of expectedTools) {
      expect(registeredToolNames).toContain(expected);
      const toolDef = server._registeredTools[expected];
      expect(toolDef?.title).toBeTruthy();
      expect(toolDef?.description).toBeTruthy();
      expect(toolDef?.annotations?.readOnlyHint).toBe(true);
      expect(toolDef?.annotations?.destructiveHint).toBe(false);
    }

    expect(registeredToolNames.length).toBe(12);
  });
});
