import {test,expect} from '@playwright/test';
import {AI_MODEL} from '../app/resume/ai-draft';

test('configured Claude model identifier has the documented format',()=>{
 expect(AI_MODEL).toBe('claude-sonnet-5-5');
 expect(AI_MODEL).toMatch(/^claude-sonnet-\d+(?:-\d+)?$/);
});
