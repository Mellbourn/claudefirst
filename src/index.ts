import * as readline from 'readline';
import { WORDS } from './words';

const R      = '\x1b[0m';
const BOLD   = '\x1b[1m';
const DIM    = '\x1b[2m';
const GREEN  = '\x1b[42m\x1b[30m';   // green bg, black text
const YELLOW = '\x1b[43m\x1b[30m';   // yellow bg, black text
const GRAY   = '\x1b[100m\x1b[37m';  // dark gray bg, light text

type State = 'correct' | 'present' | 'absent' | 'unused';

interface Cell {
  letter: string;
  state: State;
}

const evaluate = (guess: string, target: string): Cell[] => {
  const cells: Cell[] = guess.split('').map(letter => ({ letter, state: 'absent' as State }));
  const pool = target.split('');

  // First pass: correct positions
  for (let i = 0; i < 5; i++) {
    if (cells[i].letter === pool[i]) {
      cells[i].state = 'correct';
      pool[i] = '';
    }
  }

  // Second pass: letters present but wrong position
  for (let i = 0; i < 5; i++) {
    if (cells[i].state === 'correct') continue;
    const j = pool.indexOf(cells[i].letter);
    if (j !== -1) {
      cells[i].state = 'present';
      pool[j] = '';
    }
  }

  return cells;
};

const coloredCell = (ch: string, state: State): string => {
  switch (state) {
    case 'correct': return `${GREEN} ${ch.toUpperCase()} ${R}`;
    case 'present': return `${YELLOW} ${ch.toUpperCase()} ${R}`;
    case 'absent':  return `${GRAY} ${ch.toUpperCase()} ${R}`;
    default:        return `${DIM}[ ]${R}`;
  }
};

const renderBoard = (rows: Cell[][]): string => {
  return Array.from({ length: 6 }, (_, i) =>
    '  ' + (rows[i]
      ? rows[i].map(c => coloredCell(c.letter, c.state)).join('')
      : `${DIM}[ ][ ][ ][ ][ ]${R}`)
  ).join('\n');
};

const renderKeyboard = (states: Map<string, State>): string => {
  const layout = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  return layout
    .map(row =>
      '  ' + row.split('').map(ch => {
        const s = states.get(ch) ?? 'unused';
        return s === 'unused'
          ? `${DIM}${ch.toUpperCase()}${R}`
          : coloredCell(ch, s);
      }).join(' ')
    )
    .join('\n');
};

const mergeStates = (states: Map<string, State>, cells: Cell[]): void => {
  const rank: Record<State, number> = { correct: 3, present: 2, absent: 1, unused: 0 };
  for (const { letter, state } of cells) {
    if (rank[state] > rank[states.get(letter) ?? 'unused']) {
      states.set(letter, state);
    }
  }
};

const play = async (): Promise<void> => {
  const target = WORDS[Math.floor(Math.random() * WORDS.length)];
  const guesses: Cell[][] = [];
  const letterStates = new Map<string, State>();
  let won = false;

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (prompt: string): Promise<string> =>
    new Promise(resolve => rl.question(prompt, resolve));

  const draw = (msg?: string) => {
    console.clear();
    console.log(`\n${BOLD}  W O R D L E${R}  ${DIM}(${guesses.length}/6)${R}\n`);
    console.log(renderBoard(guesses));
    console.log();
    console.log(renderKeyboard(letterStates));
    console.log();
    if (msg) console.log(`  ${msg}\n`);
  };

  draw();

  while (guesses.length < 6 && !won) {
    let input: string;
    try {
      input = (await ask('  Guess: ')).trim().toLowerCase();
    } catch {
      break;
    }

    if (input.length !== 5 || !/^[a-z]+$/.test(input)) {
      draw('Enter a 5-letter word.');
      continue;
    }

    const cells = evaluate(input, target);
    mergeStates(letterStates, cells);
    guesses.push(cells);

    if (input === target) {
      won = true;
      const praise = ['Genius!', 'Magnificent!', 'Impressive!', 'Splendid!', 'Great!', 'Phew!'];
      draw(`${BOLD}${GREEN} ${praise[guesses.length - 1]} ${R}`);
    } else {
      draw();
    }
  }

  if (!won) {
    draw(`The word was ${BOLD}${target.toUpperCase()}${R}.`);
  }

  rl.close();
};

play().catch(err => {
  console.error(err);
  process.exit(1);
});
