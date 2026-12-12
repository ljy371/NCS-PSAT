import { login, signup, reset } from './auth.js';
import { home } from './home.js';
import { level } from './level.js';
import { random, types, past, mock } from './setup.js';
import { solve } from './solve.js';
import { result, review } from './result.js';
import { wrong } from './wrong.js';
import { stats } from './stats.js';
import { concepts, settings } from './misc.js';

export const views = { login, signup, reset, home, level, random, types, past, mock, solve, result, review, wrong, stats, concepts, settings };
