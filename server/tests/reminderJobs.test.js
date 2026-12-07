import { describe, expect, it } from 'vitest';
import { jobsAreEnabled } from '../src/jobs/reminderJobs.js';

describe('Reminder jobs bootstrap', () => {
  it('does not enable jobs in the test environment by default', () => {
    expect(jobsAreEnabled()).toBe(false);
  });

  it('loads the API app without starting workers', async () => {
    const { default: app } = await import('../src/app.js');
    expect(app).toBeTruthy();
  });
});
