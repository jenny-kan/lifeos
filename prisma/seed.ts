// LifeOS database seed.
// Run with: bun run db:seed   (package.json: "db:seed" -> tsx prisma/seed.ts)
// Requires a PostgreSQL DATABASE_URL (postgresql://user:pass@host:5432/db).
import { readFileSync } from 'node:fs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { hashPassword } from '../src/lib/password-crypto';

function loadDatabaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    for (const line of readFileSync('.env', 'utf8').split('\n')) {
      const match = line.match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/);
      if (match) {
        const value = match[1].replace(/^["']|["']$/g, '');
        if (value) return value;
      }
    }
  } catch {
    // .env is optional.
  }
  throw new Error('DATABASE_URL must be set to a PostgreSQL connection string.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: loadDatabaseUrl() }),
});

const DEMO_PASSWORD = 'LifeOS-Demo-2026';

// Deterministic PRNG so reruns produce the same data (we wipe first anyway).
function mulberry32(seed: number) {
  let a = seed;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20260213);

function randInt(min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pickSome<T>(items: T[], min: number, max: number): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, randInt(min, max));
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - Math.round(days * 24 * 60 * 60 * 1000));
}

interface SeedStep {
  title: string;
  content: string;
  tip?: string;
}

interface SeedGuide {
  slug: string;
  title: string;
  summary: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  minutes: number;
  verified: boolean;
  featured: boolean;
  premium: boolean;
  tags: string[];
  sources: { title: string; url: string }[];
  steps: SeedStep[];
  createdDaysAgo: number;
}

interface SeedTip {
  title: string;
  content: string;
  category: string;
  author: 'sam' | 'priya' | 'marcus' | 'lena';
  status: 'approved' | 'pending';
  score: number;
  createdDaysAgo: number;
}

const CATEGORIES = [
  {
    slug: 'home-repair',
    name: 'Home & Repair',
    icon: 'wrench',
    sort: 1,
    description: 'Fix, maintain and improve your home with confidence.',
  },
  {
    slug: 'money-finance',
    name: 'Money & Finance',
    icon: 'piggy-bank',
    sort: 2,
    description: 'Save more, spend smarter and plan ahead.',
  },
  {
    slug: 'technology',
    name: 'Technology',
    icon: 'cpu',
    sort: 3,
    description: 'Get more from your devices, accounts and data.',
  },
  {
    slug: 'career-productivity',
    name: 'Career & Productivity',
    icon: 'briefcase',
    sort: 4,
    description: 'Focus deeper, organize better and work with intention.',
  },
  {
    slug: 'health-wellness',
    name: 'Health & Wellness',
    icon: 'heart-pulse',
    sort: 5,
    description: 'Small daily habits for energy, sleep and calm.',
  },
  {
    slug: 'kitchen-cooking',
    name: 'Kitchen & Cooking',
    icon: 'chef-hat',
    sort: 6,
    description: 'Cook better, waste less and enjoy the process.',
  },
  {
    slug: 'travel',
    name: 'Travel',
    icon: 'plane',
    sort: 7,
    description: 'Pack light, plan less and travel smarter.',
  },
];

const GUIDES: SeedGuide[] = [
  // 1 ---------------------------------------------------------------
  {
    slug: 'fix-running-toilet',
    title: 'Fix a Running Toilet in Under 30 Minutes',
    summary: 'Diagnose whether the flapper, fill valve or float is wasting water, then replace or adjust the part yourself with a screwdriver and a ten-dollar flapper.',
    category: 'home-repair',
    difficulty: 'beginner',
    minutes: 15,
    verified: true,
    featured: false,
    premium: false,
    tags: ['toilet', 'plumbing', 'repair', 'diy'],
    sources: [
      { title: 'U.S. EPA WaterSense - Fix a Leak', url: 'https://www.epa.gov/watersense' },
      { title: 'U.S. EPA - How We Use Water at Home', url: 'https://www.epa.gov/watersense/how-we-use-water' },
    ],
    createdDaysAgo: 288,
    steps: [
      {
        title: 'Identify the culprit',
        content:
          'Take the tank lid off and listen. A constant hiss points to the fill valve; a slow trickle into the bowl points to the flapper. For proof, add a few drops of food coloring to the tank and wait 15 minutes without flushing — if color shows up in the bowl, the flapper is leaking.',
      },
      {
        title: 'Shut off the water supply',
        content:
          'Turn the valve behind the toilet clockwise until it stops, then flush to drain most of the tank. Hold the handle down so as much water as possible exits. Sponge out the remainder if you plan to remove any parts.',
      },
      {
        title: 'Replace the flapper',
        content:
          'Unhook the old flapper from the overflow tube pegs and detach its chain, then take it to a hardware store to match the exact model. Universal flappers fit most toilets but not all. Hook the new one on, reconnect the chain, and leave just a little slack so it seals fully.',
        tip: 'A warped or mineral-crusted flapper is the most common cause of a running toilet, and replacements cost under ten dollars.',
      },
      {
        title: 'Adjust the fill valve and float',
        content:
          'If water keeps creeping past the overflow tube, lower the float: screw the plastic cup down, bend a brass arm slightly, or slide the clip on the float rod. Set the water level to the line marked inside the tank, usually about an inch below the top of the overflow tube.',
      },
      {
        title: 'Test and check for leaks',
        content:
          'Turn the supply back on and let the tank refill — the level should stop at the fill line, not the overflow tube. Flush twice and confirm the flapper seats properly each time. Check around the base for seepage before you put the lid back on.',
      },
    ],
  },
  // 2 ---------------------------------------------------------------
  {
    slug: 'unclog-drain-without-chemicals',
    title: 'Unclog a Drain Without Harsh Chemicals',
    summary: 'Clear most slow or blocked drains with a plunger, baking soda and hot water, then finish with a cheap drain snake — no corrosive chemical cleaners required.',
    category: 'home-repair',
    difficulty: 'beginner',
    minutes: 20,
    verified: true,
    featured: false,
    premium: false,
    tags: ['drain', 'plumbing', 'cleaning', 'diy'],
    sources: [
      { title: 'U.S. EPA - How to Care for Your Septic System', url: 'https://www.epa.gov/septic' },
      { title: 'U.S. HUD - Healthy Homes', url: 'https://www.hud.gov/program_offices/healthy_homes' },
    ],
    createdDaysAgo: 272,
    steps: [
      {
        title: 'Try the plunger first',
        content:
          'Use a flat-bottom cup plunger for sinks, not the flange type made for toilets. Block the overflow opening with a wet rag, add enough water to cover the cup, and plunge with steady strokes for 20 to 30 seconds. The pressure often breaks soft clogs immediately.',
      },
      {
        title: 'Flush with baking soda and hot water',
        content:
          'Pour half a cup of baking soda down the drain, follow with a kettle of just-boiled water for metal pipes or very hot tap water for PVC, and wait five minutes. The heat and mild abrasion clear greasy buildup. Repeat once if the drain is still slow.',
      },
      {
        title: 'Snake the drain',
        content:
          'Feed a 15-to-25-foot drain snake into the opening and crank the handle while pushing forward. When you feel resistance you have reached the clog — keep cranking to hook or break it, then withdraw the cable slowly. Wipe it clean as it comes out.',
      },
      {
        title: 'Clean the P-trap',
        content:
          'Place a bucket under the curved pipe beneath the sink and unscrew the slip nuts by hand. Pull out hair and debris, rinse the trap, and reassemble with the washers facing the right way. Hand-tight plus a quarter turn is enough — over-tightening cracks plastic.',
      },
      {
        title: 'Prevent the next clog',
        content:
          'Install mesh hair catchers in showers and bathroom sinks. Never pour cooking grease down the kitchen drain — keep a jar for it and bin it once it solidifies. Run hot water for 30 seconds after each use to keep residues moving.',
        tip: 'A monthly baking soda and hot water flush costs pennies and keeps slow drains from becoming blocked ones.',
      },
    ],
  },
  // 3 ---------------------------------------------------------------
  {
    slug: 'silence-a-squeaky-door',
    title: 'Silence a Squeaky Door in Five Minutes',
    summary: 'Track down the dry hinge pin behind the noise, lubricate it with the right product (or plain soap), and stop the squeak without removing the door.',
    category: 'home-repair',
    difficulty: 'beginner',
    minutes: 10,
    verified: false,
    featured: false,
    premium: false,
    tags: ['door', 'hinges', 'repair', 'diy'],
    sources: [
      { title: 'U.S. HUD - Healthy Homes and Maintenance', url: 'https://www.hud.gov/program_offices/healthy_homes' },
    ],
    createdDaysAgo: 90,
    steps: [
      {
        title: 'Find the noisy hinge',
        content:
          'Swing the door slowly and watch each hinge to pinpoint the one that squeaks. Have a helper move the door while you listen, or work one hinge at a time. Squeaks almost always come from a dry or dirty hinge pin.',
      },
      {
        title: 'Pop the hinge pins',
        content:
          'Close the door so it supports itself, place a flathead screwdriver under the head of a pin, and tap upward with a hammer until you can pull the pin out with pliers. Remove pins one hinge at a time — with the others still engaged, the door will not fall.',
      },
      {
        title: 'Choose the right lubricant',
        content:
          'Silicone spray or white lithium grease works best for metal hinges. Petroleum-based oils attract dust and turn gummy. In a pinch, rubbing a plain soap bar or wax candle on the pin is dry, clean and surprisingly long-lasting.',
      },
      {
        title: 'Clean and coat the pins',
        content:
          'Wipe each pin with steel wool or a rag to strip old grime, then coat it evenly with your lubricant. For hinges painted over in layers, run steel wool along the knuckles too. Slide the pin back in and tap it home gently.',
      },
      {
        title: 'Swing test and wipe up',
        content:
          'Open and close the door ten times to work the lubricant into the knuckles. Wipe away excess so it does not collect dust or stain the paint. Repeat on the other hinges if any noise remains.',
      },
    ],
  },
  // 4 ---------------------------------------------------------------
  {
    slug: 'build-emergency-fund',
    title: 'Build a Six-Month Emergency Fund on Any Income',
    summary: 'Size the fund from your real monthly spend, automate it on payday, park it in a separate high-yield account, and use the 50 percent windfall rule to reach six months of coverage.',
    category: 'money-finance',
    difficulty: 'intermediate',
    minutes: 90,
    verified: true,
    featured: true,
    premium: true,
    tags: ['emergency fund', 'savings', 'budgeting', 'finance'],
    sources: [
      { title: 'Consumer Financial Protection Bureau', url: 'https://www.consumerfinance.gov/' },
      { title: 'FDIC - Deposit Insurance and Consumer Resources', url: 'https://www.fdic.gov/' },
    ],
    createdDaysAgo: 265,
    steps: [
      {
        title: 'Calculate your true monthly burn',
        content:
          'Add up rent or mortgage, utilities, groceries, insurance, debt minimums and transport for a typical month — use three real bank statements, not memory. Your target is that number times six, or times three if you are in a stable two-income household.',
      },
      {
        title: 'Open a separate high-yield account',
        content:
          'Keep the fund at a different bank than your checking, ideally one paying real interest with no debit card attached. The one-to-two-day transfer friction is a feature: it blocks impulse spending while keeping money reachable in an actual emergency.',
      },
      {
        title: 'Automate a payday transfer',
        content:
          'Schedule an automatic transfer for the day your paycheck lands, even if it is only 25 or 50 dollars. You cannot spend what you never see. Increase the amount by half of every raise before your lifestyle absorbs it.',
      },
      {
        title: 'Apply the windfall rule',
        content:
          'Send 50 percent of every windfall — tax refunds, bonuses, cash gifts — straight to the fund before deciding anything about the rest. Windfall dollars bypass the psychological pain of saving, which makes them the cheapest dollars you will ever bank.',
      },
      {
        title: 'Set milestone checkpoints',
        content:
          'Break the big number into mini-goals: one month of expenses, then three, then six. Celebrate each one cheaply. Check a single progress chart monthly, not daily — watching daily makes steady savers anxious and slow savers quit.',
      },
      {
        title: 'Keep it liquid and boring',
        content:
          'The fund belongs in cash or cash equivalents, never stocks or crypto — you cannot afford it to be down 20 percent the month you lose your job. After any withdrawal, replenish it first, before other goals get money again.',
      },
      {
        title: 'Define what counts as an emergency',
        content:
          'Job loss, medical deductibles and urgent home or car repairs qualify. Holidays, concert tickets and phone upgrades do not. Decide in writing now to protect future-you from rationalizing later. This guide is educational content, not financial advice.',
        tip: 'If your income varies, save a fixed percentage of each check instead of a fixed amount so the fund grows in good months automatically.',
      },
    ],
  },
  // 5 ---------------------------------------------------------------
  {
    slug: 'negotiate-lower-bills',
    title: 'Negotiate a Lower Bill in One 15-Minute Call',
    summary: 'Prepare three competitor offers, reach the retention department, and deliver a calm cancellation-ready script that reliably knocks dollars off internet, phone and insurance bills.',
    category: 'money-finance',
    difficulty: 'intermediate',
    minutes: 45,
    verified: true,
    featured: true,
    premium: true,
    tags: ['negotiation', 'bills', 'savings', 'finance'],
    sources: [
      { title: 'Federal Communications Commission - Consumer Center', url: 'https://www.fcc.gov/' },
      { title: 'Federal Trade Commission - Consumer Advice', url: 'https://www.ftc.gov/' },
      { title: 'USA.gov - Consumer Issues', url: 'https://www.usa.gov/' },
    ],
    createdDaysAgo: 250,
    steps: [
      {
        title: 'Gather your leverage first',
        content:
          'Pull three competitor promotions for your area, print your last six payment records, and know exactly what you pay today including fees and equipment charges. Ten minutes of screenshots turns a vague plea into a business case.',
      },
      {
        title: 'Call retention, not sales',
        content:
          'Dial regular support and say: "I am thinking about canceling — can you transfer me to the retention or loyalty department?" Retention agents hold discounts that front-line agents do not. Mid-week mornings usually reach staff with shorter queues.',
      },
      {
        title: 'Use the cancellation script',
        content:
          'Say: "I have been a customer for X years and my bill has gone from A to B. Competitor offers C for the same service. What can you do to keep me?" Then stop talking — silence does the negotiating. The first number is an opener, not a limit.',
      },
      {
        title: 'Escalate politely if refused',
        content:
          'If the first agent offers nothing, ask what happens to your account if you cancel — final bill, equipment return — then request a supervisor. Walking through cancellation logistics signals you are serious without turning the call hostile.',
      },
      {
        title: 'Shop insurance quotes yearly',
        content:
          'For auto and home insurance, collect three quotes with identical coverage before calling your insurer and ask them to match the best one. Loyalty frequently costs more than switching — insurers count on inertia. Bundle auto and home only if the math actually wins.',
      },
      {
        title: 'Book an annual reminder',
        content:
          'Promotional rates quietly expire, so put a recurring calendar reminder 11 months out. Note the rep name, reference number and every discount agreed in your call log — you will want those details next year when the bill creeps back up.',
        tip: 'End every call by asking: "Is this the best you can do today?" It costs nothing and often unlocks a second discount on the spot.',
      },
    ],
  },
  // 6 ---------------------------------------------------------------
  {
    slug: 'audit-subscriptions',
    title: 'Audit Your Subscriptions and Save Hundreds a Year',
    summary: 'Sweep twelve months of statements for recurring charges, apply the cancellation test to each one, and turn the annual review into a ritual that stops silent price creep.',
    category: 'money-finance',
    difficulty: 'beginner',
    minutes: 30,
    verified: true,
    featured: true,
    premium: false,
    tags: ['subscriptions', 'budgeting', 'savings', 'finance'],
    sources: [
      { title: 'Federal Trade Commission - Consumer Advice', url: 'https://www.ftc.gov/' },
      { title: 'Consumer Financial Protection Bureau', url: 'https://www.consumerfinance.gov/' },
    ],
    createdDaysAgo: 232,
    steps: [
      {
        title: 'Scan twelve months of statements',
        content:
          'Search your bank and card statements for recurring charges — most apps let you filter by merchant or export a CSV. Flag anything monthly, quarterly or annual that you do not recognize instantly. This one pass usually surfaces two to four forgotten subscriptions.',
      },
      {
        title: 'List them with real prices',
        content:
          'Build a simple list: service, monthly cost, last-used date. Sort by yearly cost so the biggest levers sit at the top. The last-used column matters most — a service you have not opened in 60 days is a candidate regardless of price.',
      },
      {
        title: 'Run the cancellation test',
        content:
          'Cancel anything you hesitate over. Most services keep your data and let you resubscribe in two minutes, and many will offer a discount the moment you try to leave. The pain of resubscribing is a useful filter: if you never feel it, you were not using it.',
      },
      {
        title: 'Downgrade instead of cancel when it fits',
        content:
          'An ad-supported tier, a family plan shared with relatives, or an annual plan at a discount can preserve most of the value for half the price. Do the math per service — downgrading beats canceling only if you will genuinely keep using it.',
      },
      {
        title: 'Total it with the Subscription Audit tool',
        content:
          'Run your list through the LifeOS Subscription Audit tool to see the yearly total and model what canceling each item saves. Seeing $540 a year next to a service you last opened in March makes the decision for you.',
      },
      {
        title: 'Repeat every January',
        content:
          'Put a yearly reminder in your calendar with your list attached. Prices creep up one to three dollars at a time and annual plans auto-renew on the exact day you forget. Fifteen minutes a year keeps the total honest.',
        tip: 'Cancel at the end of a billing period and set a calendar note for the last day you paid through — you keep access you already bought.',
      },
    ],
  },
  // 7 ---------------------------------------------------------------
  {
    slug: 'back-up-digital-life',
    title: 'Back Up Your Entire Digital Life the 3-2-1 Way',
    summary: 'Apply the 3-2-1 rule — three copies, two media, one off-site — to your photos, documents and password vault, then test restores quarterly so the backup is real.',
    category: 'technology',
    difficulty: 'intermediate',
    minutes: 40,
    verified: true,
    featured: true,
    premium: false,
    tags: ['backup', 'data', 'security', '3-2-1'],
    sources: [
      { title: 'CISA - Secure Our World', url: 'https://www.cisa.gov/secure-our-world' },
      { title: 'Cybersecurity and Infrastructure Security Agency', url: 'https://www.cisa.gov/' },
    ],
    createdDaysAgo: 244,
    steps: [
      {
        title: 'Learn the 3-2-1 rule',
        content:
          'Keep three copies of important data, on two different types of media, with one copy off-site. A laptop plus an external drive plus a cloud backup satisfies it. The rule exists because every storage device eventually fails — the only question is when.',
      },
      {
        title: 'Inventory what actually matters',
        content:
          'List your irreplaceable data: photos, documents, tax records, your password manager vault, work portfolios. Most people find it is under 100 gigabytes. Apps and operating systems are re-downloadable and not worth backing up.',
      },
      {
        title: 'Set up the local copy',
        content:
          'Buy an external SSD or hard drive at least twice the size of your data set and use the built-in tools — File History on Windows or Time Machine on macOS — to back up automatically. If leaving the drive attached feels risky, plug it in one scheduled day a week.',
      },
      {
        title: 'Add the off-site copy',
        content:
          'Choose a reputable cloud backup or sync service and enable client-side encryption where offered so only you can read the files. For cold archives, rotate a second drive to a relative\'s house or a safe deposit box twice a year.',
      },
      {
        title: 'Cover your phone',
        content:
          'Enable the built-in device backup for settings and app data, and separately export your photos to your computer monthly. Phone backups protect the system; manual exports protect the pictures themselves — you want both.',
      },
      {
        title: 'Test restores quarterly',
        content:
          'A backup you have never restored is a hope, not a backup. Once a quarter, recover a few random files to a different folder and open them. Put it on the calendar — this is the step everyone skips and everyone regrets skipping.',
        tip: 'Encrypt the backup drive too. A lost external drive with ten years of tax records on it is a data breach, not just a lost gadget.',
      },
    ],
  },
  // 8 ---------------------------------------------------------------
  {
    slug: 'speed-up-slow-laptop',
    title: 'Make a Slow Laptop Feel New Again',
    summary: 'Cut startup programs, free 20 percent of storage, install updates properly, and decide when a $50 SSD upgrade beats replacing the machine entirely.',
    category: 'technology',
    difficulty: 'beginner',
    minutes: 35,
    verified: true,
    featured: false,
    premium: false,
    tags: ['laptop', 'performance', 'maintenance', 'hardware'],
    sources: [
      { title: 'CISA - Secure Our World', url: 'https://www.cisa.gov/secure-our-world' },
      { title: 'U.S. EPA - Electronics Donation and Recycling', url: 'https://www.epa.gov/recycle/electronics' },
    ],
    createdDaysAgo: 226,
    steps: [
      {
        title: 'Cut startup programs',
        content:
          'Open Task Manager (Ctrl+Shift+Esc) on Windows or System Settings - Login Items on macOS, and disable everything you do not need at boot. Updaters, chat apps and sync agents each add seconds and background load. Keep antivirus and anything you truly use daily.',
      },
      {
        title: 'Free at least 20 percent of storage',
        content:
          'Solid-state drives slow down sharply when nearly full. Move photos and video to an external drive or the cloud, empty the downloads folder, and use the built-in cleanup tools to cross the 20-percent-free threshold. Performance returns noticeably once you do.',
      },
      {
        title: 'Install updates and restart properly',
        content:
          'Run every pending OS, driver and browser update, then do a full shutdown instead of closing the lid. A restart clears leaked memory and applies patches that may have been pending for weeks — many "slow laptop" complaints are just months of uptime.',
      },
      {
        title: 'Practice browser tab discipline',
        content:
          'Every open tab holds memory, and sites like video players keep running in the background. Close tabs you have not touched in a day or stash them with a session manager. Disable browser extensions you no longer use — each one hooks every page load.',
      },
      {
        title: 'Decide on an SSD or RAM upgrade',
        content:
          'If the machine still boots from a spinning hard drive, a budget SATA SSD is the single biggest speed upgrade you can buy. If it only stutters with many apps open, going to 16 GB of RAM helps. Laptops past about nine years are usually not worth either.',
        tip: 'Check the model on the manufacturer support page before buying parts — some thin laptops have soldered RAM that cannot be upgraded.',
      },
      {
        title: 'Blow the dust out',
        content:
          'Overheating forces the CPU to slow itself down. Once a year, power off completely and use short bursts of compressed air through the vents — never a vacuum. If the fan runs constantly and the case stays hot, thermal throttling is part of your slowdown.',
      },
    ],
  },
  // 9 ---------------------------------------------------------------
  {
    slug: 'create-strong-passwords',
    title: 'Create Strong Passwords You Can Actually Remember',
    summary: 'Use long random-word passphrases instead of symbol soup, never reuse them, let a password manager handle the rest, and switch on two-factor authentication everywhere that matters.',
    category: 'technology',
    difficulty: 'beginner',
    minutes: 20,
    verified: true,
    featured: false,
    premium: false,
    tags: ['passwords', 'security', 'password manager', '2fa'],
    sources: [
      { title: 'NIST SP 800-63B Digital Identity Guidelines', url: 'https://pages.nist.gov/800-63-3/sp800-63b.html' },
      { title: 'CISA - Multifactor Authentication', url: 'https://www.cisa.gov/mfa' },
    ],
    createdDaysAgo: 215,
    steps: [
      {
        title: 'Understand why length wins',
        content:
          'Current guidance (NIST SP 800-63B) favors long passphrases over short complexity. A six-word passphrase is vastly harder to crack than "P@ssw0rd!" because length multiplies the search space exponentially, while symbol substitution adds almost nothing.',
      },
      {
        title: 'Build a passphrase you can remember',
        content:
          'String together four to six unrelated words with a number or symbol: "copper-lantern-drift-42-moose". Keep the words genuinely unrelated — song lyrics and famous quotes are guessed by attackers first. Type it a few times and it sticks within a day.',
      },
      {
        title: 'Never reuse passwords',
        content:
          'One breach at any site you have ever used hands attackers the key to your email, bank and everything else. Password reuse is how minor leaks turn into identity theft. If remembering them all is the problem, the next step is the fix.',
      },
      {
        title: 'Adopt a password manager',
        content:
          'A reputable password manager generates and stores a unique long password for every site; you only remember the master passphrase. Install its browser extension so autofill works, and write the master passphrase on paper kept somewhere safe — paper cannot be hacked remotely.',
      },
      {
        title: 'Generate strong passwords with LifeOS',
        content:
          'Use the LifeOS Password Generator for accounts where a random password is fine. It creates long, unique strings you never need to memorize, because the manager remembers them for you.',
        tip: 'Prioritize unique passwords for your email and your password manager first — those two unlock everything else.',
      },
      {
        title: 'Turn on two-factor authentication',
        content:
          'Add a second factor — an authenticator app or hardware key — to email, banking and password manager accounts before anything else. Even a perfect password can be phished; a second factor usually cannot. Prefer app-based codes over SMS where the option exists.',
      },
    ],
  },
  // 10 --------------------------------------------------------------
  {
    slug: 'rebuild-your-sleep',
    title: 'Rebuild Your Sleep in 14 Nights',
    summary: 'Anchor a fixed wake time, get morning light, set a caffeine curfew eight to ten hours before bed, and give your bedroom a cool, dark, quiet setup — the levers that actually move sleep quality.',
    category: 'health-wellness',
    difficulty: 'intermediate',
    minutes: 60,
    verified: true,
    featured: true,
    premium: false,
    tags: ['sleep', 'habits', 'energy', 'routine'],
    sources: [
      { title: 'CDC - About Sleep', url: 'https://www.cdc.gov/sleep' },
      { title: 'National Heart, Lung, and Blood Institute', url: 'https://www.nhlbi.nih.gov/' },
    ],
    createdDaysAgo: 205,
    steps: [
      {
        title: 'Fix your wake time first',
        content:
          'Pick one wake-up time and hold it every day, weekends included, for 14 days. Bedtimes follow wake times — anchoring the morning is what rebuilds the rhythm, not lying in bed early while wide awake. This is the single highest-leverage sleep change.',
      },
      {
        title: 'Get morning light within an hour',
        content:
          'Go outside for 10 to 20 minutes of daylight soon after waking, or use a bright light box on dark winter mornings. Morning light is the primary signal that sets your internal clock — and outdoor light on an overcast day still beats a bright indoor bulb.',
      },
      {
        title: 'Set a caffeine curfew',
        content:
          'Caffeine has a half-life of five to six hours, so an afternoon coffee is still working at bedtime. Stop caffeine 8 to 10 hours before sleep — for an 11 pm bedtime that means 1 to 3 pm. Tea, cola and pre-workout drinks count; check your actual intake.',
      },
      {
        title: 'Build a 30-minute wind-down',
        content:
          'Dim the lights, put screens away, and repeat the same sequence nightly: shower, stretch, light reading. The routine itself becomes the cue for sleepiness. Keep the last half hour genuinely boring — your brain needs a runway, not a finale.',
        tip: 'If you want proof it works, track only two things: your wake time and how you feel at 3 pm.',
      },
      {
        title: 'Set the bedroom up for sleep',
        content:
          'Aim for a cool room around 65 F (18 C), fully dark with blackout curtains or a sleep mask, and quiet with earplugs or white noise if needed. Reserve the bed for sleep — working and scrolling in bed teach your brain that bed means wakefulness.',
      },
      {
        title: 'Handle midnight waking calmly',
        content:
          'If you wake and cannot drift back within about 20 minutes, get up, keep the lights low, do something dull, and return when sleepy. Staying in bed frustrated teaches your brain that bed equals frustration — breaking that association is the point.',
      },
      {
        title: 'Know when to see a doctor',
        content:
          'Persistent insomnia lasting more than a month, loud snoring with daytime exhaustion, or waking up gasping all deserve a medical evaluation — effective treatments exist. This guide is educational content and is not medical advice.',
      },
    ],
  },
  // 11 --------------------------------------------------------------
  {
    slug: 'morning-routine',
    title: 'Build a 20-Minute Morning Routine That Sticks',
    summary: 'Anchor a tiny routine to a habit you already have, prepare the night before, and protect it with a two-minute minimum version for the days everything goes wrong.',
    category: 'health-wellness',
    difficulty: 'beginner',
    minutes: 25,
    verified: true,
    featured: false,
    premium: false,
    tags: ['habits', 'morning', 'routine', 'energy'],
    sources: [
      { title: 'CDC - Physical Activity Basics', url: 'https://www.cdc.gov/physical-activity-basics' },
      { title: 'MentalHealth.gov', url: 'https://www.mentalhealth.gov/' },
    ],
    createdDaysAgo: 190,
    steps: [
      {
        title: 'Anchor to an existing habit',
        content:
          'Attach the new routine to something you already do without fail — after the first coffee, after brushing teeth, after letting the dog out. Anchoring beats willpower because the existing habit becomes the trigger and no decision is required.',
      },
      {
        title: 'Prep the night before',
        content:
          'Lay out clothes, fill the water bottle, and write the one thing that must get done tomorrow on a sticky note. Every decision you remove at 6 am is energy saved for the routine itself.',
      },
      {
        title: 'Start with five minutes only',
        content:
          'Begin with a version so small it cannot fail: one glass of water, two minutes of stretching, one written line. For the first two weeks the goal is showing up, not results. Expand only after fourteen consecutive days.',
      },
      {
        title: 'Choose one thing per slot',
        content:
          'A routine of water, movement and planning beats a nine-step program you abandon by Thursday. Pick the one element that most changes how your day feels and let everything else be an optional extra.',
        tip: 'Habit stacking works both ways: never stack two new habits at once. One anchor, one new behavior.',
      },
      {
        title: 'Apply the two-minute floor',
        content:
          'On chaotic mornings, do a two-minute version instead of skipping — fill the water, breathe, write one line. The chain of "I did something" matters more than the workout; a kept promise to yourself is what builds the habit.',
      },
      {
        title: 'Review weekly, adjust monthly',
        content:
          'Every Sunday, ask which part you skipped and why, then shrink it or swap it out. Routines are living systems — keep what earns its place and cut the parts that only exist to make you feel guilty.',
      },
    ],
  },
  // 12 --------------------------------------------------------------
  {
    slug: 'inbox-zero',
    title: 'Reach Inbox Zero in One Session — and Keep It',
    summary: 'Process with the 4Ds — do, delegate, defer, delete — archive the stale backlog in one bulk move, then hold the line with filters, templates and a 15-minute daily pass.',
    category: 'career-productivity',
    difficulty: 'intermediate',
    minutes: 50,
    verified: true,
    featured: false,
    premium: true,
    tags: ['email', 'inbox zero', 'productivity', 'workflow'],
    sources: [
      { title: 'CISA - Secure Our World', url: 'https://www.cisa.gov/secure-our-world' },
      { title: 'Federal Trade Commission - Consumer Advice', url: 'https://www.ftc.gov/' },
    ],
    createdDaysAgo: 180,
    steps: [
      {
        title: 'Separate processing from writing',
        content:
          'Processing means deciding what each message is, not answering everything. Open the inbox intending to make one decision per item, top to bottom, in a single pass. Replying is just one of four possible decisions.',
      },
      {
        title: 'Apply the 4Ds to everything',
        content:
          'For each email: Do it if it takes under two minutes, Delegate it by forwarding with a clear ask, Defer it by adding it to your task list and archiving, or Delete it. Deciding in seconds is the entire discipline — most messages are Delete or Defer.',
      },
      {
        title: 'Bulk archive the old backlog',
        content:
          'Select everything older than 30 days and archive it in one move. Anything truly important will resurface; the rest was already dead. You cannot reach zero by answering four thousand stale emails one at a time.',
        tip: 'If archiving everything feels reckless, sort by sender first and bulk-archive the obvious noise — newsletters, receipts, notifications.',
      },
      {
        title: 'Build filters and labels',
        content:
          'Create filters that auto-label and archive newsletters, receipts and notifications so they never touch the inbox again. Five good filters remove the majority of daily volume permanently.',
      },
      {
        title: 'Turn repeats into templates',
        content:
          'For any email you have written more than twice this month, save a template with placeholders. Most "individual" replies differ by only a name and a date — templates cut a five-minute reply to thirty seconds.',
      },
      {
        title: 'Keep it with a 15-minute daily pass',
        content:
          'Book one 15-minute slot at the same time daily to process back to zero. If the inbox overflows between slots, that is a filter problem, not a discipline problem — fix the filter.',
      },
    ],
  },
  // 13 --------------------------------------------------------------
  {
    slug: 'weekly-review',
    title: 'Run a 30-Minute Weekly Review That Actually Sticks',
    summary: 'Hold a Friday calendar slot, clear your open loops into one trusted list, pick three priorities for next week, and capture it all in a five-line template you can maintain forever.',
    category: 'career-productivity',
    difficulty: 'beginner',
    minutes: 30,
    verified: true,
    featured: false,
    premium: false,
    tags: ['weekly review', 'productivity', 'planning', 'gtd'],
    sources: [
      { title: 'American Psychological Association', url: 'https://www.apa.org/' },
      { title: 'MentalHealth.gov', url: 'https://www.mentalhealth.gov/' },
    ],
    createdDaysAgo: 168,
    steps: [
      {
        title: 'Book a real calendar slot',
        content:
          'Put 30 minutes on Friday afternoon — the week is finished but next week is close enough to plan. Treat it like a meeting with your boss: the first skipped week is usually the last review you ever do.',
      },
      {
        title: 'Review wins and misses',
        content:
          'Write down three things that went well and one that did not. Two minutes of honest wins builds the motivation to keep reviewing, and naming the miss without judgment tells you exactly what to adjust.',
      },
      {
        title: 'Clear open loops',
        content:
          'Sweep your inbox, notes app and desk for anything unresolved — commitments, waiting-on items, stray ideas. Move each into one trusted task list with a next physical action, or drop it deliberately. The goal is a trusted list, not a longer one.',
      },
      {
        title: 'Pick three priorities for next week',
        content:
          'Choose the three outcomes that would make next week a success, and schedule time blocks for each before anything else claims the space. More than three is a wish list, not a plan.',
        tip: 'Write priorities as finished outcomes ("draft sent to client"), not activities ("work on draft").',
      },
      {
        title: 'Close with a five-line template',
        content:
          'Keep notes in a repeatable template: Wins / Misses / Cleared / Top 3 / One improvement. Copy last week\'s file, rename it, and the whole review takes 30 minutes instead of an hour of deciding where to start.',
      },
    ],
  },
  // 14 --------------------------------------------------------------
  {
    slug: 'time-block-your-day',
    title: 'Time-Block Your Day in 10 Minutes',
    summary: 'List everything first, assign deep work to your peak energy hours, protect it with a titled block, and add buffers so the schedule survives contact with reality.',
    category: 'career-productivity',
    difficulty: 'beginner',
    minutes: 25,
    verified: true,
    featured: true,
    premium: false,
    tags: ['time blocking', 'productivity', 'focus', 'planning'],
    sources: [
      { title: 'American Psychological Association - Research on Multitasking', url: 'https://www.apa.org/' },
      { title: 'CDC - Work and Health', url: 'https://www.cdc.gov/' },
    ],
    createdDaysAgo: 152,
    steps: [
      {
        title: 'List everything first',
        content:
          'Before blocking anything, write down every task and commitment for the day, including email, errands and the meeting you forgot. Scheduling a partial list guarantees the unscheduled parts eat the schedule. Ten minutes of listing makes the blocking honest.',
      },
      {
        title: 'Group by energy, not topic',
        content:
          'Place deep, thinking-heavy work in your natural peak hours — mornings for most people — and batch shallow work like email, calls and admin into one or two low-energy blocks. Matching task type to energy is the entire advantage over a to-do list.',
      },
      {
        title: 'Protect the deep work block',
        content:
          'Give your hardest block a title, silence notifications, and close every unrelated tab. One protected 90-minute block outperforms four fragmented hours. If someone else controls your calendar, book it as a meeting with yourself.',
      },
      {
        title: 'Add buffer blocks',
        content:
          'Schedule 15 to 25 minutes of buffer after every meeting or deep block. Work always overflows, and unbuffered schedules collapse at the first delay. Buffers also give you somewhere to move a task when the day goes sideways.',
        tip: 'Run the LifeOS Pomodoro Timer inside work blocks: 25 minutes on, 5 off. The timer externalizes discipline and signals focus to others.',
      },
      {
        title: 'Re-plan at lunch, not never',
        content:
          'When the morning explodes, spend two minutes at lunch redrawing the afternoon instead of abandoning the plan. A half-executed time-blocked day still beats a fully reactive one.',
      },
    ],
  },
  // 15 --------------------------------------------------------------
  {
    slug: 'meal-prep-five-dinners',
    title: 'Meal Prep Five Dinners in 90 Minutes',
    summary: 'Plan around two proteins, two grains and three vegetables, roast everything on two sheet pans, and rotate sauces so Thursday does not taste like Sunday.',
    category: 'kitchen-cooking',
    difficulty: 'intermediate',
    minutes: 90,
    verified: true,
    featured: false,
    premium: false,
    tags: ['meal prep', 'cooking', 'batch cooking', 'food safety'],
    sources: [
      { title: 'USDA Food Safety and Inspection Service', url: 'https://www.fsis.usda.gov/' },
      { title: 'FoodSafety.gov', url: 'https://www.foodsafety.gov/' },
    ],
    createdDaysAgo: 138,
    steps: [
      {
        title: 'Pick two proteins, two grains, three vegetables',
        content:
          'Plan five dinners from a 2+2+3 base — for example chicken thighs and chickpeas, rice and couscous, plus broccoli, peppers and sweet potatoes. The combinations create variety while shopping and cooking stay batch-friendly.',
      },
      {
        title: 'Oven-sheet everything at once',
        content:
          'Roast two trays simultaneously at 425 F: proteins on one, vegetables on the other, grains going on the stove meanwhile. Line trays with parchment for zero cleanup. When the oven does most of the work, 90 minutes covers all five dinners.',
      },
      {
        title: 'Vary with sauces, not recipes',
        content:
          'One roasted base becomes five different dinners with sauces: peanut, chimichurri, yogurt-tahini, marinara, teriyaki. Make two of them on Sunday — they hold for a week and kill the classic meal-prep boredom.',
        tip: 'Store sauces in squeeze bottles or small jars so plating a "different" dinner takes ten seconds.',
      },
      {
        title: 'Cool before sealing containers',
        content:
          'Let hot food stop steaming before lids go on — spread it shallow or leave containers open — and refrigerate within two hours per USDA guidance. Portion into five containers and label each with contents and date.',
      },
      {
        title: 'Store safely and visibly',
        content:
          'Keep the fridge at or below 40 F and eat cooked meals within three to four days; freeze anything meant for later on prep day. Store meals at eye level with the day marked — invisible leftovers become science experiments.',
      },
      {
        title: 'Keep a rotation, not a rut',
        content:
          'Photograph each week\'s trays and note what you got tired of. Rotate at most one new recipe in per week and keep two anchor meals you would happily eat anytime.',
      },
    ],
  },
  // 16 --------------------------------------------------------------
  {
    slug: 'pack-carry-on-week',
    title: 'Pack for a Week in One Carry-On',
    summary: 'Build a three-color capsule wardrobe, roll and cube it, follow the TSA 3-1-1 liquids rule, and wear your bulkiest items so the bag stays under the airline limit.',
    category: 'travel',
    difficulty: 'beginner',
    minutes: 20,
    verified: false,
    featured: false,
    premium: false,
    tags: ['packing', 'carry-on', 'travel', 'capsule wardrobe'],
    sources: [
      { title: 'TSA - Travel Tips and Prohibited Items', url: 'https://www.tsa.gov/travel' },
      { title: 'U.S. State Department - International Travel', url: 'https://travel.state.gov/' },
    ],
    createdDaysAgo: 75,
    steps: [
      {
        title: 'Choose a three-color capsule',
        content:
          'Build every outfit from three coordinating colors — for example navy, grey and cream — plus one accent. Every top then matches every bottom, which is how five tops, three bottoms and two shoes become two weeks of outfits.',
      },
      {
        title: 'Lay it out, then cut 20 percent',
        content:
          'Pile the full wish list on the bed and remove a fifth of it before anything touches the bag. Trips need less than you think, and laundry exists everywhere. Leave 20 percent of the bag empty for the return leg.',
      },
      {
        title: 'Roll clothes and use cubes',
        content:
          'Roll soft clothes like t-shirts and knits to save space and reduce wrinkles; fold stiff items like dress shirts flat. Two or three packing cubes keep categories separate — tops, bottoms, and a dirty-laundry cube for the trip home.',
        tip: 'Shoes go along the bag\'s spine with socks stuffed inside — they hold shape and use dead space.',
      },
      {
        title: 'Follow the 3-1-1 liquids rule',
        content:
          'Carry-on liquids must be 3.4 ounces (100 ml) or smaller and all fit in one quart-size clear bag per TSA rules. Solid alternatives — shampoo bars, stick sunscreen, toothpaste tablets — free up the entire quota. Check medication rules before you fly.',
      },
      {
        title: 'Wear the bulkiest items',
        content:
          'Boots, jeans and the heavy jacket travel on your body, not in the bag. On warm legs, tie the jacket around your waist or stow it overhead. This one move frees roughly a third of a carry-on.',
      },
      {
        title: 'Do a digital double-check',
        content:
          'Photograph the packed bag and its contents for insurance, and keep scans of your passport and itinerary in cloud storage. If your airline enforces a weight limit, weigh the bag on a bathroom scale before leaving home.',
      },
    ],
  },
];

const TIPS: SeedTip[] = [
  // 12 approved
  {
    title: 'Freeze leftover herbs in olive oil',
    content:
      'Chop leftover herbs, press a spoonful into each ice-cube slot, top with olive oil and freeze. Drop a cube straight into the pan when a recipe calls for fresh herbs.',
    category: 'kitchen-cooking',
    author: 'priya',
    status: 'approved',
    score: 38,
    createdDaysAgo: 172,
  },
  {
    title: 'Rubber band grip for stripped screws',
    content:
      'Lay a wide rubber band over a stripped screw head and press the driver in while turning slowly. The rubber fills the damaged slots and gives enough grip to back the screw out.',
    category: 'home-repair',
    author: 'marcus',
    status: 'approved',
    score: 31,
    createdDaysAgo: 165,
  },
  {
    title: 'The two-minute clutter rule',
    content:
      'If a task takes less than two minutes, do it the moment you notice it instead of writing it down. Small tasks cost more to track than to finish.',
    category: 'career-productivity',
    author: 'sam',
    status: 'approved',
    score: 27,
    createdDaysAgo: 158,
  },
  {
    title: 'One annual ISP call saved me $180',
    content:
      'I call my internet provider once a year and ask retention what they can do to keep me. Two calls in two years cut my bill by $180 total. Be polite and mention competitor prices.',
    category: 'money-finance',
    author: 'sam',
    status: 'approved',
    score: 24,
    createdDaysAgo: 149,
  },
  {
    title: 'Store natural peanut butter upside down',
    content:
      'Natural peanut butter separates because there is no emulsifier in it. Store the jar upside down so the oil works back through the paste and it stays spreadable without stirring.',
    category: 'kitchen-cooking',
    author: 'lena',
    status: 'approved',
    score: 19,
    createdDaysAgo: 140,
  },
  {
    title: 'A dry towel speeds up laundry drying',
    content:
      'Throw a dry bath towel in with a wet load for the first 15 minutes of drying. It soaks up moisture and shortens the cycle; pull it out once it is damp.',
    category: 'home-repair',
    author: 'marcus',
    status: 'approved',
    score: 17,
    createdDaysAgo: 132,
  },
  {
    title: 'Photograph your fridge before shopping',
    content:
      'Snap a photo of your open fridge and pantry before heading to the store. At the supermarket you can check what you actually have instead of buying a third jar of mustard.',
    category: 'kitchen-cooking',
    author: 'priya',
    status: 'approved',
    score: 15,
    createdDaysAgo: 124,
  },
  {
    title: 'Automate bills just after payday',
    content:
      'Set every autopay date to the day after payday. Bills leave before the balance looks spendable and you stop stressing about overdrafts at the end of the month.',
    category: 'money-finance',
    author: 'priya',
    status: 'approved',
    score: 13,
    createdDaysAgo: 113,
  },
  {
    title: 'Keep a donations box in the closet',
    content:
      'Keep a small donations box at the back of the closet. When something does not fit or gets replaced, it goes in the box instead of back on the shelf. Donate when it is full.',
    category: 'home-repair',
    author: 'lena',
    status: 'approved',
    score: 11,
    createdDaysAgo: 102,
  },
  {
    title: 'Bulk unsubscribe via email search',
    content:
      "Search your inbox for the word 'unsubscribe' and process every result in one sitting. Ten minutes once beats deleting the same newsletters every morning for a year.",
    category: 'technology',
    author: 'sam',
    status: 'approved',
    score: 10,
    createdDaysAgo: 88,
  },
  {
    title: 'A damp towel revives stale bread',
    content:
      'Wrap a day-old loaf in a damp towel and warm it at 300 F for about ten minutes. The steam softens the inside and the crust comes back crispy.',
    category: 'kitchen-cooking',
    author: 'lena',
    status: 'approved',
    score: 8,
    createdDaysAgo: 72,
  },
  {
    title: 'Keep a $20 behind your phone case',
    content:
      'Fold a twenty-dollar bill behind your phone case. It saves the day your wallet is lost or a card gets declined far from home.',
    category: 'travel',
    author: 'marcus',
    status: 'approved',
    score: 6,
    createdDaysAgo: 58,
  },
  // 3 pending (plausible but needing review)
  {
    title: 'Microwave your sponge to disinfect it',
    content:
      'Zap a damp kitchen sponge on high for two minutes to kill the bacteria inside and make it last longer. Not sure this timing works for every microwave wattage.',
    category: 'kitchen-cooking',
    author: 'sam',
    status: 'pending',
    score: 0,
    createdDaysAgo: 40,
  },
  {
    title: 'Use rice to dry out a wet phone',
    content:
      'If your phone gets wet, bury it in a bowl of dry rice overnight and it will usually work again by morning. Heard this from a friend and tried it once with mixed results.',
    category: 'technology',
    author: 'lena',
    status: 'pending',
    score: 0,
    createdDaysAgo: 26,
  },
  {
    title: 'Vinegar cycle for a cloudy dishwasher',
    content:
      "Run an empty dishwasher cycle with a cup of white vinegar once a month to strip hard-water film. Only tried it twice, so check if it is safe for your machine's seals.",
    category: 'kitchen-cooking',
    author: 'marcus',
    status: 'pending',
    score: 0,
    createdDaysAgo: 12,
  },
];

async function main(): Promise<void> {
  // Wipe in FK-safe order.
  await prisma.helpfulVote.deleteMany();
  await prisma.tipVote.deleteMany();
  await prisma.toolConfig.deleteMany();
  await prisma.session.deleteMany();
  await prisma.guideStep.deleteMany();
  await prisma.guide.deleteMany();
  await prisma.tip.deleteMany();
  await prisma.category.deleteMany();
  await prisma.newsletterSubscriber.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = hashPassword(DEMO_PASSWORD);

  // Users ------------------------------------------------------------
  const alex = await prisma.user.create({
    data: {
      email: 'admin@lifeos.dev',
      name: 'Alex Rivera',
      passwordHash,
      role: 'admin',
      plan: 'lifetime',
      reputation: 480,
      createdAt: daysAgo(545),
    },
  });
  const priya = await prisma.user.create({
    data: {
      email: 'priya@lifeos.dev',
      name: 'Priya Patel',
      passwordHash,
      role: 'member',
      plan: 'pro',
      reputation: 210,
      createdAt: daysAgo(365),
    },
  });
  const marcus = await prisma.user.create({
    data: {
      email: 'marcus@lifeos.dev',
      name: 'Marcus Johnson',
      passwordHash,
      role: 'member',
      plan: 'free',
      reputation: 90,
      createdAt: daysAgo(300),
    },
  });
  const sam = await prisma.user.create({
    data: {
      email: 'sam@lifeos.dev',
      name: 'Sam Chen',
      passwordHash,
      role: 'member',
      plan: 'free',
      reputation: 35,
      createdAt: daysAgo(240),
    },
  });
  const lena = await prisma.user.create({
    data: {
      email: 'lena@lifeos.dev',
      name: 'Lena Novak',
      passwordHash,
      role: 'member',
      plan: 'free',
      reputation: 15,
      createdAt: daysAgo(90),
    },
  });

  const users = [alex, priya, marcus, sam, lena];

  // Categories ---------------------------------------------------------
  const categoryIds: Record<string, string> = {};
  for (const c of CATEGORIES) {
    const created = await prisma.category.create({
      data: { slug: c.slug, name: c.name, icon: c.icon, sort: c.sort, description: c.description },
    });
    categoryIds[c.slug] = created.id;
  }

  // Guides -------------------------------------------------------------
  let helpfulVoteCount = 0;
  for (const g of GUIDES) {
    const createdAt = daysAgo(g.createdDaysAgo);
    const updatedAt = daysAgo(g.createdDaysAgo * (randInt(30, 55) / 100));

    const guide = await prisma.guide.create({
      data: {
        slug: g.slug,
        title: g.title,
        summary: g.summary,
        categoryId: categoryIds[g.category],
        authorId: alex.id,
        authorName: alex.name,
        difficulty: g.difficulty,
        minutes: g.minutes,
        tags: g.tags.join(', '),
        premium: g.premium,
        featured: g.featured,
        published: true,
        verified: g.verified,
        sources: JSON.stringify(g.sources),
        views: randInt(150, 3800),
        createdAt,
        updatedAt,
        steps: {
          create: g.steps.map((s, index) => ({
            order: index + 1,
            title: s.title,
            content: s.content,
            tip: s.tip ?? null,
          })),
        },
      },
    });

    // Helpful votes from 2-5 of the seed users (unique constraint respected).
    for (const voter of pickSome(users, 2, 5)) {
      await prisma.helpfulVote.create({
        data: {
          userId: voter.id,
          guideId: guide.id,
          createdAt: daysAgo(randInt(2, g.createdDaysAgo - 1)),
        },
      });
      helpfulVoteCount++;
    }
  }

  // Tips ----------------------------------------------------------------
  const authorMap = { sam, priya, marcus, lena };
  let tipVoteCount = 0;
  for (const t of TIPS) {
    const author = authorMap[t.author];
    const tip = await prisma.tip.create({
      data: {
        title: t.title,
        content: t.content,
        categoryId: categoryIds[t.category],
        authorId: author.id,
        authorName: author.name,
        status: t.status,
        score: t.score,
        createdAt: daysAgo(t.createdDaysAgo),
      },
    });

    // A few votes on approved tips: 2-5 users, mostly upvotes.
    if (t.status === 'approved') {
      for (const voter of pickSome(users, 2, 5)) {
        if (voter.id === author.id) continue;
        await prisma.tipVote.create({
          data: {
            userId: voter.id,
            tipId: tip.id,
            value: rng() < 0.85 ? 1 : -1,
            createdAt: daysAgo(randInt(1, Math.max(2, t.createdDaysAgo - 1))),
          },
        });
        tipVoteCount++;
      }
    }
  }

  // Summary --------------------------------------------------------------
  const [userCount, categoryCount, guideCount, guideStepCount, tipCount, voteCount] = await Promise.all([
    prisma.user.count(),
    prisma.category.count(),
    prisma.guide.count(),
    prisma.guideStep.count(),
    prisma.tip.count(),
    prisma.tipVote.count(),
  ]);

  console.log('LifeOS seed complete.');
  console.log(`  users:            ${userCount}`);
  console.log(`  categories:       ${categoryCount}`);
  console.log(`  guides:           ${guideCount}`);
  console.log(`  guide steps:      ${guideStepCount}`);
  console.log(`  helpful votes:    ${helpfulVoteCount}`);
  console.log(`  tips:             ${tipCount}`);
  console.log(`  tip votes:        ${tipVoteCount}`);
  console.log('Demo password for all accounts: LifeOS-Demo-2026');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
