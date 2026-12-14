import type {
  AggregateKeyStat,
  AppLanguage,
  DrillMode,
  DrillPackResult,
} from '../types/typing';
import {
  getBaseKeyForChar,
  getDisplayKeyLabel,
  getFingerForKey,
  isPolishDiacritic,
  isRehabFocusKey,
} from '../data/keyboardMap';
import {
  PL_ADAPTIVE_LEXICON_DIACRITICS,
  PL_ADAPTIVE_LEXICON_PLAIN,
  PL_BALANCED_WORDS_DIACRITICS,
  PL_BALANCED_WORDS_PLAIN,
  PL_LEFT_REANCHOR_PATTERNS_DIACRITICS,
  PL_LEFT_REANCHOR_PATTERNS_PLAIN,
  PL_LEFT_REANCHOR_WORDS_DIACRITICS,
  PL_LEFT_REANCHOR_WORDS_PLAIN,
  PL_RIGHT_ANTI_INDEX_PATTERNS_DIACRITICS,
  PL_RIGHT_ANTI_INDEX_PATTERNS_PLAIN,
  PL_RIGHT_ANTI_INDEX_WORDS_DIACRITICS,
  PL_RIGHT_ANTI_INDEX_WORDS_PLAIN,
} from '../data/polishWords';
import { getFocusLabel } from '../i18n/translations';

export interface ModeMeta {
  id: DrillMode;
  label: string;
  shortDesc: string;
  habitGoal: string;
  anchorCue: string;
}

export const DRILL_MODES: ModeMeta[] = [
  {
    id: 'left-reanchor',
    label: 'Left Re-anchor',
    shortDesc: 'Anti-WASD pinky activation',
    habitGoal: 'Keep left index anchored on F while waking up left pinky on A, Q, and Z.',
    anchorCue: 'Keep Left Index on F · Pinky owns A / Q / Z',
  },
  {
    id: 'right-anti-index',
    label: 'Right Anti-Index',
    shortDesc: 'Index-to-outer rapid rolls',
    habitGoal: 'Rapid rolls between J/U/H/N/M and K/L/;/I/O/P/,/. to make index-hopping slow and awkward.',
    anchorCue: 'Keep Right Index on J · Roll outward to K / L / ;',
  },
  {
    id: 'balanced-rehab',
    label: 'Balanced Rehab',
    shortDesc: 'Weak-finger weighted words',
    habitGoal: 'Real English words weighted toward your weakest fingers: left pinky, right ring, and right pinky.',
    anchorCue: 'Smooth 10-finger flow · Prioritize zero errors',
  },
  {
    id: 'adaptive-weakness',
    label: 'Adaptive Weakness',
    shortDesc: 'Targets your slowest keys',
    habitGoal: 'Dynamically drills the slowest and most error-prone keys recorded in your previous rounds.',
    anchorCue: 'Targeted bottleneck repair from your telemetry',
  },
];

// Mode 1: Left-Hand Re-anchor (Anti-WASD)
const LEFT_REANCHOR_PATTERNS = [
  'af', 'fa', 'as', 'sa', 'qa', 'aq', 'az', 'za', 'afq', 'qaf',
  'faz', 'zaf', 'asdf', 'fdsa', 'qaz', 'zaq', 'wsx', 'faw', 'awf',
  'afs', 'sfa', 'fax', 'xaf', 'qas', 'zsa', 'fqa', 'afz', 'swaz',
];

const LEFT_REANCHOR_WORDS = [
  'fast', 'safe', 'jazz', 'aqua', 'quartz', 'staff', 'gaze', 'flag',
  'craft', 'quasar', 'facade', 'faze', 'dazzle', 'wax', 'flax', 'sway',
  'scarf', 'quake', 'dwarf', 'draft', 'flask', 'spark', 'quaff', 'salsa',
  'plaza', 'zebra', 'fable', 'wafer', 'squall', 'azure', 'blaze', 'graze',
  'qualm', 'shaft', 'waft', 'raft', 'daft', 'awash', 'squad', 'quash',
  'bazaar', 'hazard', 'lizard', 'wizard', 'alfalfa', 'safari', 'stanza',
  'falafel', 'alfresco', 'cascade', 'quaver', 'swathe', 'zestful', 'quasar',
];

// Mode 2: Right-Hand Anti-Index Isolation
const RIGHT_ANTI_INDEX_PATTERNS = [
  'jl', 'lj', 'jo', 'oj', 'jp', 'pj', 'ki', 'ik', 'lo', 'ol',
  'op', 'po', 'jkl;', ';lkj', 'ju', 'uj', 'uo', 'ou', 'io', 'oi',
  'kl', 'lk', 'l;', ';l', 'jn', 'mk', 'm,', 'l.', 'p;', 'ko',
  'lp', 'pl', 'jlo', 'olp', 'jkp', 'ilo', 'ukl', 'hlo', 'nlo', 'mko',
  'j;l', 'k;o', 'j.l', 'k,i', 'uip', 'hop',
];

const RIGHT_ANTI_INDEX_WORDS = [
  'look', 'pool', 'loop', 'kilo', 'only', 'opinion', 'lollipop', 'join',
  'million', 'plump', 'polio', 'onion', 'pupil', 'linen', 'minimum',
  'monopoly', 'link', 'pink', 'plonk', 'milk', 'silk', 'pill', 'hill',
  'kill', 'poll', 'knoll', 'jolly', 'holly', 'folio', 'koala', 'pulp',
  'plop', 'moon', 'noon', 'loom', 'hook', 'nook', 'pull', 'hull',
  'mull', 'lull', 'oil', 'lion', 'loin', 'polo', 'solo', 'pinion',
  'minion', 'union', 'null', 'punk', 'junk', 'hunk', 'monk', 'honk',
  'plunk', 'ink', 'oink', 'pop', 'mop', 'hop', 'lop', 'lip', 'kip',
  'nip', 'hip', 'pip', 'yolk', 'folk', 'jolt', 'molt', 'plume', 'bloom',
];

// Mode 3: Balanced Rehab Words (real English words heavy on L-Pinky, R-Ring, R-Pinky, R-Middle)
const BALANCED_REHAB_WORDS = [
  'apollo', 'plaza', 'oppose', 'pillow', 'qualify', 'zealous', 'proposal',
  'lollipop', 'popular', 'alcohol', 'balloon', 'applause', 'parallel',
  'diploma', 'episode', 'folklore', 'gallop', 'halcyon', 'jigsaw',
  'kilogram', 'lullaby', 'mailbox', 'opal', 'pajamas', 'quizzical',
  'shallow', 'topaz', 'uphold', 'volcano', 'wallop', 'zephyr', 'almanac',
  'apology', 'asphalt', 'aquarium', 'blossom', 'callous', 'colossal',
  'compel', 'display', 'equator', 'explode', 'flawless', 'glamour',
  'harpoon', 'implore', 'jackpot', 'keyhole', 'leopard', 'marigold',
  'nocturnal', 'outlook', 'palazzo', 'polygon', 'quibble', 'resolve',
  'scallop', 'tableau', 'unspool', 'valiant', 'whirlpool', 'zoology',
  'sample', 'simple', 'couple', 'people', 'purple', 'puzzle', 'ripple',
  'staple', 'temple', 'topple', 'triple', 'apple', 'maple', 'panel',
  'pedal', 'petal', 'pixel', 'polar', 'portal', 'postal', 'pistol',
  'global', 'local', 'moral', 'mortal', 'normal', 'orphan', 'parcel',
  'patrol', 'pencil', 'plural', 'poodle', 'scroll', 'signal', 'spiral',
  'stroll', 'symbol', 'tackle', 'tangle', 'visual', 'vocal', 'whistle',
];

// Full combined English lexicon for Adaptive Weakness filtering
const ADAPTIVE_LEXICON = Array.from(
  new Set([
    ...LEFT_REANCHOR_WORDS,
    ...RIGHT_ANTI_INDEX_WORDS,
    ...BALANCED_REHAB_WORDS,
    'anchor', 'balance', 'beacon', 'branch', 'brisk', 'bronze', 'cabin',
    'cactus', 'canvas', 'carbon', 'carpet', 'cedar', 'chalk', 'chrome',
    'cipher', 'clarity', 'clover', 'cobalt', 'comet', 'copper', 'coral',
    'cradle', 'creek', 'crisp', 'crystal', 'curtain', 'custom', 'dagger',
    'delta', 'denim', 'depth', 'desert', 'detail', 'device', 'dialog',
    'direct', 'dock', 'domain', 'double', 'dragon', 'drift', 'driven',
    'ember', 'emblem', 'engine', 'epoch', 'equity', 'errand', 'ethics',
    'exact', 'exotic', 'export', 'fabric', 'factor', 'falcon', 'fender',
    'ferry', 'fiber', 'field', 'figure', 'filter', 'finger', 'finish',
    'fjord', 'flame', 'flint', 'flora', 'fluid', 'focus', 'forest',
    'forge', 'formal', 'forum', 'fossil', 'foster', 'frame', 'fridge',
    'frost', 'fusion', 'galaxy', 'garden', 'garnet', 'gather', 'gauge',
    'gentle', 'geyser', 'ginger', 'glacier', 'glance', 'glider', 'goblet',
    'granite', 'gravel', 'griffin', 'groove', 'ground', 'guitar', 'harbor',
    'harvest', 'haven', 'hazel', 'hearth', 'helium', 'helmet', 'herald',
    'hermit', 'horizon', 'humble', 'hybrid', 'icicle', 'ignite', 'impact',
    'indigo', 'influx', 'ingot', 'inland', 'insect', 'intake', 'invert',
    'island', 'ivory', 'jacket', 'jasper', 'javelins', 'jester', 'jigsaw',
    'jockey', 'journal', 'journey', 'jubilant', 'judge', 'jungle', 'junior',
    'juniper', 'kayak', 'keel', 'kernel', 'kettle', 'keypad', 'khaki',
    'kindle', 'kinetic', 'kingdom', 'knapsack', 'knight', 'knuckle', 'label',
    'lagoon', 'lantern', 'larch', 'laser', 'latch', 'laurel', 'lavish',
    'ledger', 'legacy', 'legend', 'lemon', 'length', 'lizard', 'locket',
    'lodge', 'logic', 'lounge', 'lumber', 'lunar', 'luster', 'lyric',
    'magnet', 'magpie', 'mallet', 'mammal', 'mango', 'mantle', 'manual',
    'marble', 'margin', 'marine', 'market', 'marrow', 'matrix', 'meadow',
    'melody', 'member', 'memoir', 'mentor', 'mercury', 'merit', 'method',
    'metric', 'middle', 'mingle', 'mirror', 'mobile', 'modern', 'module',
    'moment', 'monkey', 'mosaic', 'motion', 'motive', 'muffin', 'mullet',
    'muscle', 'museum', 'mustard', 'mutual', 'myrtle', 'napkin', 'narrow',
    'native', 'nebula', 'nectar', 'needle', 'nephew', 'nickel', 'nimble',
    'nimbus', 'noble', 'nomad', 'noodle', 'nordic', 'north', 'notary',
    'notion', 'novice', 'nozzle', 'nugget', 'number', 'nutmeg', 'nylon',
    'oasis', 'object', 'oblong', 'obtain', 'ocelot', 'octave', 'ocular',
    'offset', 'olive', 'omega', 'onward', 'opaque', 'opera', 'optic',
    'option', 'oracle', 'orange', 'orbit', 'orchard', 'orchid', 'order',
    'organ', 'orient', 'origin', 'osprey', 'otter', 'outlaw', 'outlet',
    'output', 'outset', 'oxygen', 'oyster', 'ozone', 'packet', 'paddle',
    'padlock', 'palace', 'palate', 'pallet', 'pamper', 'panda', 'panic',
    'panther', 'pantry', 'papaya', 'paper', 'parade', 'parlor', 'parrot',
    'partly', 'pastry', 'patent', 'pathos', 'patron', 'pattern', 'pebble',
    'pecan', 'pelican', 'pendulum', 'penguin', 'pepper', 'perch', 'period',
    'permit', 'person', 'petrol', 'pewter', 'phantom', 'phase', 'phoenix',
    'phrase', 'piano', 'picket', 'pickle', 'picnic', 'pigeon', 'pillar',
    'pilot', 'pimple', 'pinch', 'pioneer', 'piping', 'pirate', 'piston',
    'pivot', 'placid', 'planet', 'plasma', 'plaster', 'plate', 'platter',
    'player', 'plaza', 'pledge', 'plenty', 'pliers', 'plight', 'plover',
    'plumb', 'plunge', 'pocket', 'podium', 'poetry', 'point', 'poise',
    'poison', 'poker', 'policy', 'polish', 'polite', 'pollen', 'pommel',
    'ponder', 'poncho', 'poplar', 'poppy', 'porch', 'porous', 'porter',
    'possum', 'poster', 'potash', 'potato', 'potion', 'pouch', 'poultry',
    'pounce', 'powder', 'power', 'praise', 'prance', 'prawn', 'preach',
    'prefer', 'prefix', 'prequel', 'preset', 'presto', 'pretty', 'prey',
    'price', 'prickle', 'pride', 'priest', 'primal', 'primer', 'prince',
    'print', 'prior', 'prism', 'prison', 'privacy', 'prize', 'probe',
    'profit', 'program', 'project', 'prolog', 'prompt', 'prone', 'prong',
    'proof', 'propel', 'proper', 'proton', 'proverb', 'provide', 'prowl',
    'proxy', 'prude', 'prune', 'psalm', 'public', 'puck', 'puddle',
    'puffin', 'pulley', 'pulpit', 'pulse', 'puma', 'pumice', 'pump',
    'pumpkin', 'punch', 'pundit', 'punish', 'puppet', 'puppy', 'purely',
    'purge', 'purify', 'purity', 'purr', 'purse', 'pursue', 'pushy',
    'putter', 'pylon', 'python', 'quail', 'quaint', 'quake', 'qualify',
    'quality', 'quanta', 'quarry', 'quart', 'quarter', 'quartet', 'quartz',
    'quasar', 'quaver', 'quay', 'queen', 'queer', 'quell', 'quench',
    'query', 'quest', 'queue', 'quiche', 'quick', 'quiet', 'quill',
    'quilt', 'quince', 'quint', 'quirk', 'quite', 'quiver', 'quiz',
    'quota', 'quote', 'rabbi', 'rabbit', 'rabble', 'rabid', 'raccoon',
    'racer', 'racket', 'radar', 'radial', 'radian', 'radio', 'radish',
    'radius', 'raffle', 'rafter', 'ragged', 'raider', 'rail', 'rainy',
    'raise', 'raisin', 'rajah', 'rally', 'ramble', 'ramen', 'ramp',
    'ranch', 'random', 'range', 'ranger', 'rankle', 'ransom', 'rapid',
    'raptor', 'rarely', 'rarity', 'rascal', 'rashly', 'raspy', 'ratchet',
    'rather', 'ratify', 'ratio', 'ration', 'rattle', 'ravage', 'raven',
    'ravine', 'ravish', 'razor', 'reach', 'react', 'reader', 'ready',
    'realm', 'reamer', 'reaper', 'reason', 'rebel', 'reboot', 'rebound',
    'rebuff', 'recall', 'recant', 'recap', 'recede', 'recent', 'recess',
    'recipe', 'recite', 'reckon', 'reclaim', 'recline', 'recoil', 'record',
    'recount', 'recoup', 'recruit', 'rector', 'recur', 'redden', 'redeem',
    'reduce', 'redwood', 'reedy', 'reefer', 'refine', 'refit', 'reflex',
    'reform', 'refuel', 'refuge', 'refund', 'refuse', 'refute', 'regain',
    'regal', 'regard', 'regent', 'regime', 'region', 'regret', 'rehab',
    'reign', 'reject', 'rejoice', 'rejoin', 'relate', 'relax', 'relay',
    'relic', 'relief', 'relish', 'relive', 'reload', 'remade', 'remain',
    'remake', 'remark', 'remedy', 'remind', 'remiss', 'remit', 'remix',
    'remorse', 'remote', 'remove', 'rename', 'render', 'renew', 'renown',
    'rental', 'reopen', 'repaid', 'repair', 'repay', 'repeal', 'repeat',
    'repel', 'repent', 'replay', 'reply', 'report', 'repose', 'reprint',
    'reproach', 'reptile', 'repute', 'request', 'require', 'rescue', 'reseed',
    'resell', 'resend', 'resent', 'reserve', 'reset', 'reside', 'resign',
    'resin', 'resist', 'resold', 'resolve', 'resort', 'resound', 'respect',
    'respite', 'respond', 'rested', 'restful', 'restore', 'result', 'resume',
    'retail', 'retain', 'retake', 'retch', 'retell', 'retina', 'retire',
    'retort', 'retrace', 'retract', 'retreat', 'return', 'reunite', 'reuse',
    'revamp', 'reveal', 'revel', 'revenge', 'revenue', 'reverb', 'revere',
    'reverse', 'revert', 'review', 'revile', 'revise', 'revive', 'revoke',
    'revolt', 'revolve', 'reward', 'rewind', 'rewire', 'reword', 'rework',
    'rewrite', 'rhythm', 'ribbon', 'riches', 'richly', 'rickety', 'riddle',
    'rider', 'ridge', 'ridicule', 'rifle', 'rigged', 'right', 'rigid',
    'rigor', 'rimmed', 'rindle', 'ringer', 'rinse', 'riot', 'ripen',
    'risen', 'riser', 'risky', 'risotto', 'ritual', 'rival', 'river',
    'rivet', 'roach', 'roamer', 'roast', 'robber', 'robin', 'robot',
    'robust', 'rocker', 'rocket', 'rocky', 'rodent', 'rodeo', 'rogue',
    'roller', 'roman', 'romp', 'rooftop', 'rookie', 'roomy', 'roost',
    'roster', 'rostrum', 'rotary', 'rotate', 'rotten', 'rotund', 'rouge',
    'rough', 'round', 'rouse', 'route', 'rover', 'rowdy', 'rower',
    'royal', 'rubber', 'rubble', 'rubric', 'ruby', 'ruckus', 'rudder',
    'ruddy', 'rudely', 'ruffle', 'rugby', 'rugged', 'ruined', 'ruler',
    'rumba', 'rumble', 'rumor', 'rumple', 'runner', 'runoff', 'runway',
    'rupee', 'rural', 'russet', 'rustic', 'rustle', 'rusty', 'rutted',
    'saber', 'sable', 'sabot', 'sachet', 'sacred', 'saddle', 'safari',
    'safely', 'safety', 'saffron', 'saggy', 'sailor', 'saint', 'salad',
    'salary', 'saline', 'saliva', 'sallow', 'salmon', 'salon', 'saloon',
    'salsa', 'salted', 'salty', 'salute', 'salve', 'salvo', 'samba',
    'sample', 'sanctum', 'sandal', 'sander', 'sandy', 'sanely', 'sanity',
    'sapling', 'sappy', 'sarong', 'sashay', 'sassy', 'satanic', 'satchel',
    'satin', 'satire', 'satyr', 'sauce', 'saucer', 'saucy', 'sauna',
    'saute', 'savage', 'savant', 'saver', 'saving', 'savior', 'savor',
    'savory', 'savvy', 'sawdust', 'sawmill', 'sawyer', 'saxon', 'scabby',
    'scalar', 'scald', 'scale', 'scallop', 'scalp', 'scaly', 'scamp',
    'scamper', 'scandal', 'scant', 'scanty', 'scarab', 'scarce', 'scare',
    'scarf', 'scarlet', 'scary', 'scatter', 'scene', 'scenic', 'scent',
    'scepter', 'schema', 'scheme', 'schism', 'scholar', 'school', 'science',
    'scoff', 'scold', 'sconce', 'scone', 'scoop', 'scoot', 'scope',
    'scorch', 'score', 'scorn', 'scotch', 'scour', 'scourge', 'scout',
    'scowl', 'scrag', 'scram', 'scramble', 'scrap', 'scrape', 'scratch',
    'scrawl', 'scrawny', 'scream', 'screech', 'screen', 'screw', 'scribe',
    'scrim', 'scrimp', 'script', 'scroll', 'scrooge', 'scrub', 'scruff',
    'scrum', 'scruple', 'scuba', 'scuff', 'scuffle', 'scull', 'sculpt',
    'scummy', 'scurry', 'scurvy', 'scuttle', 'scythe', 'seabed', 'seadog',
    'seafood', 'seagull', 'sealer', 'seaman', 'seamy', 'seance', 'seaport',
    'search', 'searing', 'season', 'seating', 'seaweed', 'secede', 'second',
    'secret', 'section', 'sector', 'secure', 'sedan', 'sedate', 'sedge',
    'sediment', 'seeder', 'seedy', 'seeing', 'seeker', 'seemly', 'seepage',
    'seesaw', 'seethe', 'segment', 'segue', 'seismic', 'seize', 'seizure',
    'seldom', 'select', 'selfie', 'seller', 'seltzer', 'semicolon', 'seminar',
    'senate', 'sender', 'senile', 'senior', 'senna', 'senor', 'sense',
    'sensor', 'sensory', 'sensual', 'sentry', 'sepal', 'sepia', 'sepsis',
    'septet', 'septic', 'septum', 'sequel', 'sequin', 'sequoia', 'serape',
    'seraph', 'serene', 'serfdom', 'serge', 'serial', 'series', 'serif',
    'sermon', 'serpent', 'serrate', 'serum', 'servant', 'server', 'service',
    'servile', 'serving', 'sesame', 'session', 'setback', 'settee', 'setter',
    'setting', 'settle', 'settler', 'seven', 'seventh', 'seventy', 'sever',
    'several', 'severe', 'sewage', 'sewer', 'sewing', 'sextant', 'sextet',
    'shabby', 'shack', 'shackle', 'shaded', 'shader', 'shadow', 'shady',
    'shaft', 'shaggy', 'shaker', 'shaky', 'shale', 'shallot', 'shallow',
    'shaman', 'shamble', 'shame', 'shampoo', 'shamrock', 'shandy', 'shanghai',
    'shank', 'shanty', 'shape', 'shapely', 'shard', 'share', 'sharer',
    'shark', 'sharp', 'sharpen', 'shatter', 'shave', 'shaven', 'shaver',
    'shawl', 'sheaf', 'shear', 'sheath', 'sheathe', 'sheave', 'sheen',
    'sheep', 'sheer', 'sheet', 'sheik', 'shekel', 'shelf', 'shell',
    'shellac', 'shelter', 'shelve', 'shepherd', 'sherbet', 'sheriff', 'sherry',
    'shield', 'shift', 'shifty', 'shimmer', 'shimmy', 'shindig', 'shine',
    'shiner', 'shingle', 'shining', 'shiny', 'shipper', 'shire', 'shirk',
    'shirt', 'shiver', 'shoal', 'shock', 'shoddy', 'shoehorn', 'shoelace',
    'shogun', 'shooing', 'shooter', 'shopper', 'shore', 'short', 'shorten',
    'shortly', 'shotgun', 'should', 'shoulder', 'shout', 'shove', 'shovel',
    'shower', 'showily', 'showing', 'showman', 'shown', 'showoff', 'showy',
    'shrank', 'shrapnel', 'shred', 'shrew', 'shrewd', 'shriek', 'shrift',
    'shrike', 'shrill', 'shrimp', 'shrine', 'shrink', 'shrive', 'shrivel',
    'shroud', 'shrub', 'shrug', 'shrunk', 'shtick', 'shuck', 'shudder',
    'shuffle', 'shunned', 'shunt', 'shush', 'shutter', 'shuttle', 'shyly',
    'shyness', 'sibilant', 'sibling', 'sibyl', 'sickbay', 'sicken', 'sickle',
    'sickly', 'sidearm', 'sidebar', 'sidecar', 'sidekick', 'sideline', 'siding',
    'sidle', 'siege', 'sienna', 'sierra', 'siesta', 'sieve', 'sifter',
    'sighing', 'sight', 'sigma', 'signal', 'signage', 'signer', 'signet',
    'signify', 'silage', 'silence', 'silent', 'silica', 'silicon', 'silken',
    'silky', 'sillily', 'silly', 'siloed', 'silted', 'silver', 'silvery',
    'simian', 'similar', 'simile', 'simmer', 'simony', 'simper', 'simple',
    'simply', 'sinew', 'sinewy', 'sinful', 'singe', 'singer', 'single',
    'singly', 'singular', 'sinister', 'sinker', 'sinking', 'sinner', 'sinuous',
    'sinus', 'siphon', 'sipper', 'sirloin', 'sirocco', 'sirup', 'sisal',
    'sissy', 'sister', 'sitcom', 'sitter', 'sitting', 'situate', 'sixfold',
    'sixpence', 'sixteen', 'sixth', 'sixties', 'sixty', 'sizable', 'sizzle',
    'skater', 'skating', 'skeet', 'skein', 'skeletal', 'skeleton', 'skeptic',
    'sketch', 'sketchy', 'skewed', 'skewer', 'skier', 'skiing', 'skiff',
    'skill', 'skilled', 'skillet', 'skimpy', 'skincare', 'skinflint', 'skinny',
    'skipper', 'skirmish', 'skirt', 'skit', 'skitter', 'skittish', 'skittle',
    'skivvy', 'skulk', 'skull', 'skunk', 'skybox', 'skydive', 'skyhook',
    'skylark', 'skylight', 'skyline', 'skyward', 'skyway', 'slacker', 'slacks',
    'slaked', 'slalom', 'slander', 'slang', 'slangy', 'slant', 'slapdash',
    'slash', 'slate', 'slather', 'slatted', 'slaughter', 'slaver', 'slavery',
    'slavish', 'slayer', 'sleaze', 'sleazy', 'sledge', 'sleek', 'sleep',
    'sleeper', 'sleepy', 'sleet', 'sleety', 'sleeve', 'sleigh', 'sleight',
    'slender', 'slept', 'sleuth', 'slice', 'slicer', 'slick', 'slicker',
    'slide', 'slider', 'slight', 'slimily', 'slimmed', 'slimmer', 'slimy',
    'sling', 'slink', 'slinky', 'slipper', 'slippy', 'slipway', 'slither',
    'sliver', 'slobber', 'slogan', 'sloop', 'sloped', 'sloppy', 'slosh',
    'sloth', 'slouch', 'slough', 'sloven', 'slowdown', 'slower', 'slowly',
    'sludge', 'sludgy', 'slugger', 'sluggish', 'sluice', 'slumber', 'slump',
    'slung', 'slunk', 'slurp', 'slurry', 'slush', 'slushy', 'slyly',
    'slyness', 'smack', 'small', 'smaller', 'smallpox', 'smarmy', 'smart',
    'smarten', 'smartly', 'smash', 'smasher', 'smatter', 'smear', 'smeary',
    'smell', 'smelly', 'smelt', 'smelter', 'smile', 'smiley', 'smirch',
    'smirk', 'smite', 'smitten', 'smith', 'smithy', 'smock', 'smoggy',
    'smoke', 'smoker', 'smokily', 'smoky', 'smolder', 'smooch', 'smooth',
    'smote', 'smother', 'smudge', 'smudgy', 'smug', 'smuggle', 'smugly',
    'smutty', 'snack', 'snaffle', 'snafu', 'snag', 'snail', 'snake',
    'snaky', 'snapper', 'snappy', 'snare', 'snarf', 'snark', 'snarky',
    'snarl', 'snatch', 'snazzy', 'sneak', 'sneaker', 'sneaky', 'sneer',
    'sneeze', 'snicker', 'snide', 'sniff', 'sniffle', 'sniffy', 'snifter',
    'snigger', 'snip', 'snipe', 'sniper', 'snippet', 'snippy', 'snit',
    'snitch', 'snivel', 'snob', 'snobby', 'snood', 'snook', 'snoop',
    'snoopy', 'snoot', 'snooty', 'snooze', 'snore', 'snorer', 'snorkel',
    'snort', 'snotty', 'snout', 'snowball', 'snowcap', 'snowfall', 'snowman',
    'snowplow', 'snowy', 'snub', 'snuck', 'snuff', 'snuffle', 'snug',
    'snuggle', 'snugly', 'soaker', 'soaking', 'soapy', 'soarer', 'soaring',
    'sobbing', 'sober', 'soberly', 'sobriety', 'soccer', 'social', 'society',
    'socket', 'sockeye', 'sodden', 'sodium', 'sofa', 'softball', 'soften',
    'softer', 'softly', 'softy', 'soggily', 'soggy', 'soiree', 'sojourn',
    'solace', 'solar', 'solder', 'soldier', 'solely', 'solemn', 'solicit',
    'solid', 'solidly', 'solitude', 'soloist', 'solstice', 'soluble', 'solution',
    'solve', 'solvent', 'solver', 'somatic', 'somber', 'sombrero', 'somebody',
    'someday', 'somehow', 'someone', 'someway', 'somewhat', 'sonant', 'sonar',
    'sonata', 'song', 'songbird', 'sonic', 'sonnet', 'sonny', 'sonorous',
    'sooner', 'sooth', 'soothe', 'sooty', 'sophist', 'soporific', 'soprano',
    'sorbet', 'sorcerer', 'sordid', 'sorely', 'soreness', 'sorghum', 'sorority',
    'sorrel', 'sorrow', 'sorry', 'sorter', 'sortie', 'sotto', 'souffle',
    'sough', 'sought', 'soulful', 'sound', 'sounder', 'soundly', 'soupy',
    'source', 'sourdough', 'sourly', 'sourness', 'souse', 'south', 'southern',
    'souvenir', 'sovereign', 'sower', 'soybean', 'space', 'spacer', 'spacial',
    'spacious', 'spade', 'spaghetti', 'spake', 'spandex', 'spangle', 'spaniel',
    'spank', 'spanner', 'spar', 'spare', 'sparely', 'sparing', 'spark',
    'sparkle', 'sparky', 'sparrow', 'sparse', 'spartan', 'spasm', 'spastic',
    'spat', 'spate', 'spatial', 'spatter', 'spatula', 'spawn', 'spay',
    'speak', 'speaker', 'spear', 'special', 'species', 'specific', 'specimen',
    'speck', 'speckle', 'specter', 'spectral', 'spectrum', 'speech', 'speed',
    'speeder', 'speedily', 'speedy', 'spell', 'speller', 'spelt', 'spend',
    'spender', 'spent', 'spew', 'sphere', 'spheric', 'sphinx', 'spice',
    'spicily', 'spicy', 'spider', 'spidery', 'spied', 'spiffy', 'spigot',
    'spike', 'spiky', 'spill', 'spilt', 'spinach', 'spinal', 'spindle',
    'spindly', 'spine', 'spinet', 'spinner', 'spiny', 'spiral', 'spire',
    'spirit', 'spit', 'spite', 'spiteful', 'spitfire', 'spittle', 'spittoon',
    'splash', 'splashy', 'splat', 'splatter', 'splay', 'spleen', 'splendid',
    'splendor', 'splice', 'splicer', 'splint', 'splinter', 'split', 'splurge',
    'splutter', 'spoil', 'spoiler', 'spoilt', 'spoke', 'spoken', 'spokes',
    'sponge', 'spongy', 'sponsor', 'spoof', 'spook', 'spooky', 'spool',
    'spoon', 'spoonful', 'spoor', 'spore', 'sport', 'sportive', 'sporty',
    'spot', 'spotless', 'spotted', 'spotter', 'spotty', 'spouse', 'spout',
    'sprain', 'sprang', 'sprat', 'sprawl', 'spray', 'sprayer', 'spread',
    'spree', 'sprig', 'spright', 'spring', 'springy', 'sprint', 'sprinter',
    'sprite', 'spritz', 'sprocket', 'sprout', 'spruce', 'sprung', 'spry',
    'spryly', 'spud', 'spume', 'spumoni', 'spumy', 'spun', 'spunk',
    'spunky', 'spur', 'spurious', 'spurn', 'spurt', 'sputnik', 'sputter',
    'spyglass', 'squab', 'squabble', 'squad', 'squadron', 'squalid', 'squall',
    'squalor', 'squander', 'square', 'squarely', 'squash', 'squashy', 'squat',
    'squatter', 'squaw', 'squawk', 'squeak', 'squeaky', 'squeal', 'squealer',
    'squeamish', 'squeegee', 'squeeze', 'squeezer', 'squelch', 'squib', 'squid',
    'squiggle', 'squiggly', 'squint', 'squire', 'squirm', 'squirmy', 'squirrel',
    'squirt', 'squish', 'squishy', 'stabber', 'stable', 'stably', 'staccato',
    'stack', 'stacker', 'stadium', 'staff', 'staffer', 'stage', 'stager',
    'stagger', 'staging', 'stagnant', 'stagnate', 'stagy', 'staid', 'stain',
    'stair', 'stairway', 'stake', 'stale', 'stalely', 'stalk', 'stalker',
    'stall', 'stallion', 'stalwart', 'stamen', 'stamina', 'stammer', 'stamp',
    'stampede', 'stance', 'stanch', 'stand', 'standard', 'standby', 'stander',
    'standoff', 'standout', 'stank', 'stanza', 'staple', 'stapler', 'star',
    'starch', 'starchy', 'stardom', 'stardust', 'stare', 'starer', 'starfish',
    'staring', 'stark', 'starkly', 'starlet', 'starlight', 'starling', 'starry',
    'start', 'starter', 'startle', 'starve', 'stash', 'state', 'stately',
    'static', 'station', 'statist', 'stator', 'statuary', 'statue', 'stature',
    'status', 'statute', 'staunch', 'stave', 'stayed', 'stayer', 'staysail',
    'stead', 'steadily', 'steady', 'steak', 'steal', 'stealth', 'stealthy',
    'steam', 'steamer', 'steamy', 'steed', 'steel', 'steely', 'steep',
    'steepen', 'steeper', 'steeple', 'steeply', 'steer', 'steerage', 'steerer',
    'stein', 'stellar', 'stem', 'stemmed', 'stench', 'stencil', 'steno',
    'stentor', 'step', 'steppe', 'stepper', 'stereo', 'sterile', 'sterling',
    'stern', 'sternly', 'sternum', 'steroid', 'stetson', 'stew', 'steward',
    'stewed', 'stick', 'sticker', 'stickle', 'stickpin', 'sticky', 'stiff',
    'stiffen', 'stiffer', 'stiffly', 'stifle', 'stigma', 'stile', 'stiletto',
    'still', 'stilly', 'stilt', 'stilted', 'stimuli', 'stimulus', 'sting',
    'stinger', 'stingily', 'stingy', 'stink', 'stinker', 'stinky', 'stint',
    'stipend', 'stipple', 'stipule', 'stir', 'stirred', 'stirrer', 'stirrup',
    'stitch', 'stoat', 'stock', 'stockade', 'stocker', 'stocking', 'stocky',
    'stodgy', 'stogie', 'stoic', 'stoical', 'stoke', 'stoker', 'stole',
    'stolen', 'stolid', 'stomach', 'stomp', 'stomper', 'stone', 'stoned',
    'stonily', 'stony', 'stood', 'stooge', 'stool', 'stoop', 'stop',
    'stopcock', 'stopgap', 'stopover', 'stoppable', 'stoppage', 'stopper', 'storage',
    'store', 'storer', 'storey', 'storied', 'stork', 'storm', 'stormy',
    'story', 'stout', 'stoutly', 'stove', 'stow', 'stowage', 'stowaway',
    'straddle', 'strafe', 'straggle', 'straight', 'strain', 'strainer', 'strait',
    'strand', 'strange', 'stranger', 'strangle', 'strap', 'strata', 'strategy',
    'stratify', 'stratum', 'stratus', 'straw', 'stray', 'streak', 'streaky',
    'stream', 'streamer', 'street', 'strength', 'stress', 'stretch', 'stretchy',
    'strew', 'strewn', 'striate', 'stricken', 'strict', 'strictly', 'stride',
    'strident', 'strife', 'strike', 'striker', 'striking', 'string', 'stringer',
    'stringy', 'strip', 'stripe', 'striped', 'striper', 'stripling', 'stripper',
    'strive', 'striven', 'strobe', 'strode', 'stroke', 'stroll', 'stroller',
    'strong', 'stronger', 'strongly', 'strontium', 'strop', 'strophe', 'strove',
    'struck', 'strudel', 'struggle', 'strum', 'strumpet', 'strung', 'strut',
    'strychnine', 'stub', 'stubble', 'stubbly', 'stubborn', 'stubby', 'stucco',
    'stuck', 'stud', 'studded', 'student', 'studied', 'studio', 'studious',
    'study', 'stuff', 'stuffing', 'stuffy', 'stumble', 'stump', 'stumper',
    'stumpy', 'stun', 'stung', 'stunk', 'stunner', 'stunning', 'stunt',
    'stunted', 'stupefy', 'stupid', 'stupidly', 'stupor', 'sturdily', 'sturdy',
    'sturgeon', 'stutter', 'sty', 'stygian', 'style', 'styler', 'stylish',
    'stylist', 'stylize', 'stylus', 'stymie', 'styptic', 'suave', 'suavely',
    'sub', 'subarea', 'subbase', 'subdue', 'subdued', 'subhead', 'subject',
    'subjoin', 'sublet', 'sublime', 'submerge', 'submit', 'suborn', 'subpart',
    'subplot', 'subpoena', 'subsea', 'subset', 'subside', 'subsidy', 'subsist',
    'subsoil', 'subtle', 'subtly', 'subtone', 'subtopic', 'subtract', 'suburb',
    'suburban', 'subvert', 'subway', 'succeed', 'success', 'succinct', 'succor',
    'succumb', 'such', 'suck', 'sucker', 'suckle', 'sucrose', 'suction',
    'sudden', 'suddenly', 'suds', 'sudsy', 'suede', 'suet', 'suffer',
    'sufferer', 'suffice', 'suffix', 'suffuse', 'sugar', 'sugary', 'suggest',
    'suit', 'suitable', 'suitably', 'suitcase', 'suite', 'suitor', 'sulfur',
    'sulk', 'sulkily', 'sulky', 'sullen', 'sullenly', 'sully', 'sultan',
    'sultana', 'sultry', 'sumac', 'summary', 'summer', 'summery', 'summit',
    'summon', 'summons', 'sump', 'sumo', 'sun', 'sunbaked', 'sunbath',
    'sunbeam', 'sunbelt', 'sunblock', 'sunburn', 'sundae', 'sunday', 'sunder',
    'sundew', 'sundial', 'sundown', 'sundry', 'sunfish', 'sung', 'sunglass',
    'sunk', 'sunken', 'sunlamp', 'sunless', 'sunlight', 'sunlit', 'sunnily',
    'sunny', 'sunrise', 'sunroof', 'sunset', 'sunshade', 'sunshine', 'sunspot',
    'suntan', 'sunup', 'sup', 'super', 'superb', 'superbly', 'superior',
    'superman', 'supine', 'supper', 'supplant', 'supple', 'supply', 'support',
    'suppose', 'suppress', 'supreme', 'surcharge', 'surcoat', 'sure', 'surefire',
    'surely', 'sureness', 'surety', 'surf', 'surface', 'surfeit', 'surfer',
    'surfing', 'surge', 'surgeon', 'surgery', 'surgical', 'surlily', 'surly',
    'surmise', 'surmount', 'surname', 'surpass', 'surplice', 'surplus', 'surprise',
    'surreal', 'surround', 'surtax', 'survey', 'surveyor', 'survival', 'survive',
    'survivor', 'sushi', 'suspect', 'suspend', 'suspense', 'sustain', 'suture',
    'svelte', 'swab', 'swaddle', 'swag', 'swagger', 'swain', 'swale',
    'swallow', 'swam', 'swami', 'swamp', 'swampy', 'swan', 'swank',
    'swanky', 'swap', 'sward', 'swarm', 'swarthy', 'swash', 'swat',
    'swatch', 'swath', 'swathe', 'swatter', 'sway', 'swear', 'sweat',
    'sweater', 'sweaty', 'swede', 'sweep', 'sweeper', 'sweeping', 'sweet',
    'sweeten', 'sweeter', 'sweetie', 'sweetly', 'swell', 'swelter', 'swept',
    'swerve', 'swift', 'swiftly', 'swig', 'swill', 'swim', 'swimmer',
    'swimming', 'swindle', 'swindler', 'swine', 'swing', 'swinger', 'swinging',
    'swipe', 'swirl', 'swirly', 'swish', 'swishy', 'swiss', 'switch',
    'swivel', 'swizzle', 'swollen', 'swoon', 'swoop', 'swoosh', 'sword',
    'swore', 'sworn', 'swum', 'swung', 'sybarite', 'sycamore', 'sycophant',
    'syllabic', 'syllable', 'syllabus', 'sylph', 'sylvan', 'symbol', 'symbolic',
    'symmetry', 'sympathy', 'symphony', 'symptom', 'synapse', 'sync', 'synch',
    'syncope', 'syndrome', 'synergy', 'synod', 'synonym', 'synopsis', 'syntax',
    'synth', 'syringe', 'syrup', 'syrupy', 'system', 'systemic', 'tabard',
    'tabasco', 'tabby', 'tabernacle', 'table', 'tableau', 'tablet', 'tabloid',
    'taboo', 'tabor', 'tabular', 'tabulate', 'tacit', 'tacitly', 'taciturn',
    'tack', 'tacker', 'tackle', 'tackler', 'tacky', 'taco', 'tact',
    'tactful', 'tactic', 'tactical', 'tactile', 'tactless', 'tadpole', 'taffeta',
    'taffy', 'tag', 'tagged', 'tagger', 'taiga', 'tail', 'tailbone',
    'tailcoat', 'tailgate', 'tailless', 'tailor', 'tailpipe', 'tailspin', 'tailwind',
    'taint', 'tainted', 'take', 'takeaway', 'takedown', 'taken', 'takeoff',
    'takeout', 'takeover', 'taker', 'taking', 'talc', 'talcum', 'tale',
    'talent', 'talented', 'talisman', 'talk', 'talker', 'talking', 'talky',
    'tall', 'taller', 'tallish', 'tallness', 'tallow', 'tally', 'tallyho',
    'talmud', 'talon', 'talus', 'tamale', 'tamarack', 'tamarind', 'tame',
    'tamely', 'tameness', 'tamer', 'tamp', 'tamper', 'tanager', 'tandem',
    'tang', 'tangelo', 'tangent', 'tangerine', 'tangible', 'tangle', 'tango',
    'tangy', 'tank', 'tankard', 'tanker', 'tankful', 'tanned', 'tanner',
    'tannery', 'tannic', 'tannin', 'tansy', 'tantalum', 'tantra', 'tantrum',
    'tap', 'tapa', 'tape', 'taper', 'tapestry', 'tapeworm', 'tapioca',
    'tapir', 'tapped', 'tapper', 'tappet', 'taproom', 'taproot', 'tar',
    'tarantula', 'tardily', 'tardy', 'tare', 'target', 'tariff', 'tarmac',
    'tarn', 'tarnish', 'taro', 'tarot', 'tarp', 'tarpaulin', 'tarpon',
    'tarragon', 'tarred', 'tarry', 'tarsal', 'tarsus', 'tart', 'tartan',
    'tartar', 'tartly', 'tartness', 'task', 'tassel', 'taste', 'tasteful',
    'taster', 'tastily', 'tasty', 'tat', 'tater', 'tatter', 'tattle',
    'tattler', 'tattoo', 'tau', 'taught', 'taunt', 'taupe', 'taurus',
    'taut', 'tautly', 'tautness', 'tavern', 'tawdry', 'tawny', 'tax',
    'taxable', 'taxation', 'taxer', 'taxi', 'taxicab', 'taxing', 'taxiway',
    'taxonomy', 'teabag', 'teach', 'teacher', 'teaching', 'teacup', 'teak',
    'teakettle', 'teal', 'team', 'teammate', 'teamster', 'teamwork', 'teapot',
    'tear', 'teardrop', 'tearful', 'teargas', 'tearless', 'tearoom', 'tease',
    'teasel', 'teaser', 'teaspoon', 'teat', 'tech', 'techie', 'technic',
    'techno', 'tectonic', 'teddy', 'tedious', 'tedium', 'tee', 'teem',
    'teeming', 'teen', 'teenage', 'teenager', 'teensy', 'teeny', 'teepee',
    'teeter', 'teeth', 'teethe', 'teething', 'teetotal', 'teflon', 'telecast',
    'telecom', 'telegram', 'telex', 'tell', 'teller', 'telling', 'telltale',
    'temp', 'temper', 'tempera', 'tempest', 'template', 'temple', 'tempo',
    'temporal', 'tempt', 'tempter', 'tempting', 'ten', 'tenable', 'tenacity',
    'tenancy', 'tenant', 'tend', 'tendency', 'tender', 'tenderly', 'tendon',
    'tendril', 'tenement', 'tenet', 'tenfold', 'tennis', 'tenon', 'tenor',
    'tenpin', 'tense', 'tensely', 'tensile', 'tension', 'tensor', 'tent',
    'tentacle', 'tented', 'tenter', 'tenth', 'tenuous', 'tenure', 'tepee',
    'tepid', 'tequila', 'terabyte', 'term', 'termed', 'terminal', 'termite',
    'tern', 'ternary', 'terrace', 'terrain', 'terrapin', 'terrene', 'terrier',
    'terrific', 'terrify', 'terrine', 'terror', 'terry', 'terse', 'tersely',
    'tertiary', 'tesla', 'tessera', 'test', 'testable', 'testate', 'tester',
    'testify', 'testily', 'testing', 'testy', 'tetanus', 'tether', 'tetra',
    'tetrad', 'text', 'textbook', 'textile', 'textual', 'texture', 'textured',
    'thalami', 'thalamus', 'than', 'thane', 'thank', 'thankful', 'thanks',
    'that', 'thatch', 'thaw', 'the', 'theater', 'theatre', 'thee',
    'theft', 'their', 'theirs', 'theism', 'theist', 'them', 'theme',
    'then', 'thence', 'theology', 'theorem', 'theory', 'therapy', 'there',
    'thereby', 'therefor', 'therein', 'thereof', 'thereon', 'thereto', 'thermal',
    'thermos', 'these', 'thesis', 'thespian', 'theta', 'they', 'thick',
    'thicken', 'thicker', 'thicket', 'thickly', 'thickset', 'thief', 'thieve',
    'thievery', 'thievish', 'thigh', 'thimble', 'thin', 'thine', 'thing',
    'think', 'thinker', 'thinking', 'thinly', 'thinned', 'thinner', 'thinness',
    'third', 'thirdly', 'thirst', 'thirsty', 'thirteen', 'thirty', 'this',
    'thistle', 'thither', 'thong', 'thoracic', 'thorax', 'thorium', 'thorn',
    'thorny', 'thorough', 'those', 'thou', 'though', 'thought', 'thousand',
    'thrall', 'thrash', 'thrasher', 'thread', 'thready', 'threat', 'threaten',
    'three', 'thresh', 'thresher', 'threw', 'thrice', 'thrift', 'thrifty',
    'thrill', 'thriller', 'thrive', 'thriven', 'throat', 'throaty', 'throb',
    'throe', 'thrombi', 'thrombus', 'throne', 'throng', 'throttle', 'through',
    'throw', 'thrower', 'thrown', 'thrum', 'thrush', 'thrust', 'thruster',
    'thud', 'thug', 'thuggish', 'thulium', 'thumb', 'thump', 'thumper',
    'thunder', 'thursday', 'thus', 'thwack', 'thwart', 'thy', 'thyme',
    'thymus', 'thyroid', 'thyself', 'tiara', 'tibia', 'tibial', 'tic',
    'tick', 'ticker', 'ticket', 'ticking', 'tickle', 'tickler', 'ticklish',
    'tidal', 'tidbit', 'tiddly', 'tide', 'tideland', 'tidemark', 'tideway',
    'tidily', 'tidiness', 'tidings', 'tidy', 'tie', 'tieback', 'tiebreak',
    'tied', 'tiepin', 'tier', 'tiered', 'tiff', 'tiffany', 'tiger',
    'tight', 'tighten', 'tighter', 'tightly', 'tightwad', 'tigress', 'tike',
    'tilde', 'tile', 'tiled', 'tiler', 'tiling', 'till', 'tillable',
    'tillage', 'tiller', 'tilt', 'tilted', 'tilter', 'timber', 'timbered',
    'timbre', 'timbrel', 'time', 'timed', 'timeless', 'timely', 'timepiece',
    'timer', 'times', 'timeworn', 'timid', 'timidity', 'timidly', 'timing',
    'timorous', 'timothy', 'timpani', 'tin', 'tincture', 'tinder', 'tine',
    'tined', 'tinfoil', 'ting', 'tinge', 'tingle', 'tingly', 'tinker',
    'tinkle', 'tinned', 'tinner', 'tinnily', 'tinnitus', 'tinny', 'tinsel',
    'tinsmith', 'tint', 'tinted', 'tintype', 'tinware', 'tiny', 'tip',
    'tipi', 'tipoff', 'tipped', 'tipper', 'tippet', 'tipple', 'tippler',
    'tippy', 'tipsily', 'tipster', 'tipsy', 'tiptoe', 'tiptop', 'tirade',
    'tire', 'tired', 'tiredly', 'tireless', 'tiresome', 'tiring', 'tiro',
    'tissue', 'tit', 'titan', 'titanic', 'titanium', 'titbit', 'tithe',
    'tither', 'titian', 'titillate', 'titlark', 'title', 'titled', 'titmouse',
    'titter', 'tittle', 'titular', 'tizzy', 'toad', 'toadstool', 'toady',
    'toast', 'toaster', 'toasty', 'tobacco', 'toboggan', 'tocsin', 'today',
    'toddle', 'toddler', 'toddy', 'toe', 'toecap', 'toed', 'toehold',
    'toenail', 'toffee', 'tofu', 'tog', 'toga', 'together', 'toggle',
    'toil', 'toiler', 'toilet', 'toilette', 'toilsome', 'tokay', 'toke',
    'token', 'told', 'tolerable', 'tolerant', 'tolerate', 'toll', 'tollbar',
    'tollbooth', 'tollgate', 'tollway', 'toluene', 'tomahawk', 'tomato', 'tomb',
    'tomboy', 'tomcat', 'tome', 'tomfool', 'tomorrow', 'tomtit', 'ton',
    'tonal', 'tonality', 'tonally', 'tone', 'toneless', 'toner', 'tong',
    'tongs', 'tongue', 'tonic', 'tonight', 'tonnage', 'tonne', 'tonsil',
    'tonsure', 'tony', 'too', 'took', 'tool', 'toolbox', 'tooling',
    'toolmaker', 'toot', 'tooth', 'toothed', 'toothily', 'toothy', 'tootle',
    'top', 'topaz', 'topcoat', 'tope', 'toper', 'topiary', 'topic',
    'topical', 'topknot', 'topless', 'topmost', 'topper', 'topping', 'topple',
    'topsail', 'topside', 'topsoil', 'topspin', 'toque', 'tor', 'torah',
    'torch', 'tore', 'toreador', 'torment', 'torn', 'tornado', 'torpedo',
    'torpid', 'torpor', 'torque', 'torrefy', 'torrent', 'torrid', 'torsion',
    'torso', 'tort', 'torte', 'tortilla', 'tortoise', 'tortuous', 'torture',
    'tory', 'toss', 'tosser', 'tossup', 'tot', 'total', 'totality',
    'totally', 'tote', 'totem', 'totemic', 'toter', 'totter', 'tottery',
    'toucan', 'touch', 'touched', 'touchily', 'touching', 'touchy', 'tough',
    'toughen', 'tougher', 'toughly', 'toupee', 'tour', 'touring', 'tourism',
    'tourist', 'tourney', 'tousle', 'tout', 'tow', 'towage', 'toward',
    'towards', 'towboat', 'towel', 'toweling', 'tower', 'towering', 'towhead',
    'towhee', 'towline', 'town', 'townie', 'township', 'townsman', 'towpath',
    'towrope', 'toxemia', 'toxic', 'toxicity', 'toxin', 'toy', 'toying',
    'toymaker', 'toyshop', 'trace', 'tracer', 'tracery', 'trachea', 'tracing',
    'track', 'trackage', 'tracker', 'tracking', 'tract', 'traction', 'tractor',
    'trade', 'trader', 'trading', 'traffic', 'tragedian', 'tragedy', 'tragic',
    'trail', 'trailer', 'train', 'trainee', 'trainer', 'training', 'trainman',
    'traipse', 'trait', 'traitor', 'tram', 'tramcar', 'trammel', 'tramp',
    'tramper', 'trample', 'tramway', 'trance', 'tranquil', 'transact', 'transept',
    'transfer', 'transit', 'transmit', 'transom', 'trap', 'trapdoor', 'trapeze',
    'trapper', 'trapping', 'trappist', 'trash', 'trashy', 'trauma', 'travail',
    'travel', 'traveler', 'traverse', 'travesty', 'trawl', 'trawler', 'tray',
    'treachery', 'treacle', 'tread', 'treadle', 'treadmill', 'treason', 'treasure',
    'treasury', 'treat', 'treatise', 'treaty', 'treble', 'trebly', 'tree',
    'treeless', 'treeline', 'treetop', 'trefoil', 'trek', 'trekker', 'trellis',
    'tremble', 'trembler', 'trembly', 'tremolo', 'tremor', 'trench', 'trend',
    'trendy', 'trepan', 'trephine', 'trepid', 'trespass', 'tress', 'trestle',
    'trey', 'triad', 'triadic', 'triage', 'trial', 'triangle', 'tribal',
    'tribe', 'tribesman', 'tribunal', 'tribune', 'tribute', 'trice', 'triceps',
    'trick', 'trickery', 'trickily', 'trickle', 'trickster', 'tricky', 'tricolor',
    'tricorn', 'tricycle', 'trident', 'tried', 'triennial', 'trier', 'trifid',
    'trifle', 'trifler', 'trifling', 'trifocal', 'trifold', 'triform', 'trig',
    'trigger', 'trigram', 'trike', 'trilby', 'trill', 'trillion', 'trillium',
    'trilogy', 'trim', 'trimaran', 'trimly', 'trimmed', 'trimmer', 'trimming',
    'trimness', 'trine', 'trinity', 'trinket', 'trio', 'triode', 'trioxide',
    'trip', 'tripart', 'tripe', 'triple', 'triplet', 'triplex', 'triply',
    'tripod', 'tripoli', 'tripper', 'tripping', 'triptych', 'tripwire', 'trireme',
    'trisect', 'trite', 'tritely', 'tritium', 'triton', 'triumph', 'triune',
    'trivet', 'trivia', 'trivial', 'trochaic', 'trochee', 'trod', 'trodden',
    'troika', 'trojan', 'troll', 'trolley', 'trollop', 'trombone', 'tromp',
    'troop', 'trooper', 'trope', 'trophy', 'tropic', 'tropical', 'trot',
    'trotter', 'trouble', 'trough', 'trounce', 'troupe', 'trouper', 'trouser',
    'trousers', 'trousseau', 'trout', 'trove', 'trowel', 'troy', 'truancy',
    'truant', 'truce', 'truck', 'truckage', 'trucker', 'trucking', 'truckle',
    'trudge', 'true', 'trueblue', 'truelove', 'truffle', 'trug', 'truism',
    'truly', 'trump', 'trumpery', 'trumpet', 'truncate', 'truncheon', 'trundle',
    'trunk', 'truss', 'trust', 'trustee', 'trustful', 'trusting', 'trusty',
    'truth', 'truthful', 'try', 'trying', 'tryout', 'tryst', 'tsar',
    'tsarina', 'tsarist', 'tsetse', 'tsunami', 'tub', 'tuba', 'tubal',
    'tubby', 'tube', 'tubeless', 'tuber', 'tubercle', 'tubing', 'tubular',
    'tubule', 'tuck', 'tucker', 'tudor', 'tuesday', 'tufa', 'tuff',
    'tuft', 'tufted', 'tug', 'tugboat', 'tuition', 'tulip', 'tulle',
    'tum', 'tumble', 'tumbler', 'tumbrel', 'tumescent', 'tumid', 'tummy',
    'tumor', 'tumult', 'tumulus', 'tun', 'tuna', 'tundra', 'tune',
    'tuneful', 'tuneless', 'tuner', 'tungsten', 'tunic', 'tuning', 'tunnel',
    'tunny', 'tup', 'tupelo', 'tuque', 'turban', 'turbid', 'turbine',
    'turbo', 'turbofan', 'turbojet', 'turbot', 'tureen', 'turf', 'turgid',
    'turkey', 'turmeric', 'turmoil', 'turn', 'turncoat', 'turner', 'turning',
    'turnip', 'turnkey', 'turnoff', 'turnout', 'turnover', 'turnpike', 'turnstile',
    'turntable', 'turpitude', 'turps', 'turquoise', 'turret', 'turtle', 'tuscan',
    'tush', 'tusk', 'tusked', 'tusker', 'tussle', 'tussock', 'tut',
    'tutelage', 'tutelar', 'tutelary', 'tutor', 'tutorial', 'tutti', 'tutu',
    'tux', 'tuxedo', 'twaddle', 'twain', 'twang', 'twangy', 'twas',
    'tweak', 'tweed', 'tweedy', 'tween', 'tweet', 'tweeter', 'tweezers',
    'twelfth', 'twelve', 'twenties', 'twenty', 'twerp', 'twice', 'twiddle',
    'twig', 'twiggy', 'twilight', 'twill', 'twin', 'twine', 'twinge',
    'twinkle', 'twinkly', 'twinned', 'twirl', 'twirler', 'twirly', 'twist',
    'twister', 'twisty', 'twit', 'twitch', 'twitchy', 'twitter', 'twixt',
    'two', 'twofer', 'twofold', 'twopence', 'twosome', 'tycoon', 'tying',
    'tyke', 'tympani', 'tympanum', 'type', 'typecast', 'typeface', 'typeset',
    'typhoid', 'typhoon', 'typhus', 'typical', 'typify', 'typing', 'typist',
    'typo', 'tyranny', 'tyrant', 'tyre', 'tyro', 'tzar', 'tzarina',
    'ubiquity', 'udder', 'ugly', 'ukulele', 'ulcer', 'ulcerate', 'ulna',
    'ulnar', 'ulster', 'ulterior', 'ultima', 'ultimate', 'ultimo', 'ultra',
    'ululate', 'umbel', 'umber', 'umbilical', 'umbra', 'umbrage', 'umbrella',
    'umiak', 'umlaut', 'ump', 'umpire', 'unabated', 'unable', 'unacted',
    'unafraid', 'unaided', 'unalloyed', 'unarmed', 'unasked', 'unaware', 'unbacked',
    'unbaked', 'unbarred', 'unbeaten', 'unbelted', 'unbend', 'unbent', 'unbiased',
    'unbid', 'unbidden', 'unbind', 'unbit', 'unbolt', 'unborn', 'unbosom',
    'unbound', 'unbowed', 'unbox', 'unbraced', 'unbraid', 'unbroken', 'unbuckle',
    'unbundle', 'unburden', 'unburned', 'unburnt', 'unbutton', 'uncaged', 'uncalled',
    'uncanny', 'uncap', 'uncapped', 'uncared', 'uncarved', 'uncase', 'uncaught',
    'unceased', 'unchain', 'unchanged', 'uncharged', 'uncharted', 'unchecked', 'unchewed',
    'unchilled', 'uncivil', 'unclad', 'unclaimed', 'unclasp', 'uncle', 'unclean',
    'unclear', 'unclench', 'unclip', 'uncloak', 'unclog', 'unclosed', 'unclothe',
    'uncloud', 'uncoiled', 'uncombed', 'uncommon', 'uncooled', 'uncooked', 'uncork',
    'uncounted', 'uncouple', 'uncouth', 'uncover', 'uncrack', 'uncrate', 'uncreated',
    'uncross', 'uncrown', 'uncrowned', 'unction', 'unctuous', 'uncurbed', 'uncurled',
    'uncut', 'undamaged', 'undated', 'undaunted', 'undead', 'undecided', 'undeniable',
    'under', 'underage', 'underarm', 'underbid', 'undercut', 'underdog', 'underdone',
    'underfed', 'underfoot', 'undergo', 'underlay', 'underlie', 'underline', 'underling',
    'undermine', 'underneath', 'underpass', 'underpay', 'underpin', 'underrate', 'undersell',
    'underset', 'underside', 'undersign', 'understand', 'undertake', 'undertow', 'underuse',
    'underwear', 'underwent', 'underwire', 'underwood', 'underwrite', 'undesired', 'undid',
    'undimmed', 'undivided', 'undo', 'undock', 'undoing', 'undone', 'undoubted',
    'undraped', 'undrawn', 'undreamed', 'undress', 'undried', 'undrilled', 'undue',
    'undulate', 'unduly', 'undying', 'unearned', 'unearth', 'unease', 'uneasily',
    'uneasy', 'uneaten', 'unedited', 'unending', 'unequal', 'unerring', 'uneven',
    'unevenly', 'unexact', 'unexcelled', 'unexcited', 'unexcused', 'unexpired', 'unexposed',
    'unfaded', 'unfailing', 'unfair', 'unfairly', 'unfaithful', 'unfamiliar', 'unfasten',
    'unfazed', 'unfed', 'unfeeling', 'unfeigned', 'unfelt', 'unfenced', 'unfertile',
    'unfetter', 'unfilled', 'unfilmed', 'unfired', 'unfit', 'unfitted', 'unfitting',
    'unfixed', 'unflagging', 'unflawed', 'unfledged', 'unflinching', 'unfocused', 'unfold',
    'unforced', 'unforded', 'unforeseen', 'unforged', 'unforgiven', 'unformed', 'unfounded',
    'unframed', 'unfree', 'unfreeze', 'unfriendly', 'unfrock', 'unfrozen', 'unfruitful',
    'unfunded', 'unfurl', 'unfused', 'ungainly', 'ungenerous', 'ungentle', 'unglazed',
    'ungloved', 'unglued', 'ungodly', 'ungoverned', 'ungraced', 'ungraceful', 'ungraded',
    'ungrateful', 'unguarded', 'unguent', 'unguided', 'unhacked', 'unhallowed', 'unhand',
    'unhanded', 'unhandled', 'unhandy', 'unhanged', 'unhappily', 'unhappy', 'unharmed',
    'unharness', 'unhatched', 'unhealed', 'unhealthy', 'unheard', 'unheated', 'unheeded',
    'unhelped', 'unhelpful', 'unhemmed', 'unheralded', 'unheroic', 'unhesitating', 'unhewn',
    'unhindered', 'unhinge', 'unhitch', 'unholy', 'unhonored', 'unhood', 'unhook',
    'unhoped', 'unhorsed', 'unhosted', 'unhoused', 'unhuman', 'unhurried', 'unhurt',
    'unhusked', 'uni', 'uniaxial', 'unibody', 'unicorn', 'unicycle', 'unified',
    'unifier', 'uniform', 'unify', 'unilateral', 'unimpeded', 'unindexed', 'uninjured',
    'uninspired', 'uninsured', 'unintended', 'uninvited', 'union', 'unionist', 'unionize',
    'unique', 'uniquely', 'unisex', 'unison', 'unit', 'unitary', 'unite',
    'united', 'uniter', 'unity', 'univalent', 'universal', 'universe', 'univocal',
    'unjust', 'unjustly', 'unkempt', 'unkept', 'unkind', 'unkindly', 'unknit',
    'unknot', 'unknowing', 'unknown', 'unlace', 'unlade', 'unladen', 'unlaid',
    'unlatch', 'unlawful', 'unleaded', 'unlearn', 'unlearned', 'unleash', 'unleavened',
    'unless', 'unlettered', 'unlicensed', 'unlicked', 'unlike', 'unlikely', 'unlimber',
    'unlimited', 'unlined', 'unlink', 'unlisted', 'unlit', 'unload', 'unlock',
    'unlooked', 'unloose', 'unloosen', 'unloved', 'unlovely', 'unloving', 'unluckily',
    'unlucky', 'unmade', 'unmailed', 'unmake', 'unman', 'unmanly', 'unmanned',
    'unmapped', 'unmarked', 'unmarred', 'unmarried', 'unmask', 'unmatched', 'unmated',
    'unmeaning', 'unmeant', 'unmeasured', 'unmeet', 'unmelted', 'unmended', 'unmerciful',
    'unmerited', 'unmet', 'unmindful', 'unmined', 'unmingled', 'unmissed', 'unmistakable',
    'unmixed', 'unmolested', 'unmoor', 'unmoral', 'unmounted', 'unmourned', 'unmoved',
    'unmoving', 'unmown', 'unmuffle', 'unmuzzle', 'unnamed', 'unnatural', 'unneeded',
    'unnerve', 'unnoticed', 'unnumbered', 'unopened', 'unopposed', 'unordered', 'unorganized',
    'unoriginal', 'unorthodox', 'unpack', 'unpaid', 'unpainted', 'unpaired', 'unpardonable',
    'unpaved', 'unpeeled', 'unpeg', 'unpen', 'unpeopled', 'unperceived', 'unperturbed',
    'unpicked', 'unpierced', 'unpiled', 'unpin', 'unpitied', 'unplaced', 'unplanned',
    'unplanted', 'unplayed', 'unpleasant', 'unpleased', 'unpledged', 'unpliable', 'unplowed',
    'unplucked', 'unplug', 'unplumbed', 'unpoetic', 'unpointed', 'unpoised', 'unpolished',
    'unpolled', 'unpolluted', 'unpopular', 'unposed', 'unposted', 'unpotted', 'unpowered',
    'unpracticed', 'unpraised', 'unprayed', 'unprejudiced', 'unprepared', 'unpressed', 'unpriced',
    'unprimed', 'unprinted', 'unprized', 'unprobed', 'unprocessed', 'unprocurable', 'unproductive',
    'unprofaned', 'unprofessed', 'unprofitable', 'unpromising', 'unprompted', 'unpronounced', 'unproved',
    'unproven', 'unprovided', 'unprovoked', 'unpruned', 'unpublished', 'unpuckered', 'unpulled',
    'unpunished', 'unpure', 'unpurged', 'unpursued', 'unqualified', 'unquenched', 'unquestioned',
    'unquiet', 'unquoted', 'unraked', 'unranked', 'unrated', 'unratified', 'unravel',
    'unrazed', 'unreachable', 'unreached', 'unread', 'unreadable', 'unready', 'unreal',
    'unrealistic', 'unrealized', 'unreaped', 'unreason', 'unreasonable', 'unrebuked', 'unreceived',
    'unreckoned', 'unclaimed', 'unrecognized', 'unrecorded', 'unrecovered', 'unredeemed', 'unreduced',
    'unreeled', 'unrefined', 'unreflected', 'unreformed', 'unrefuted', 'unregarded', 'unregistered',
    'unregulated', 'unrehearsed', 'unrelated', 'unrelaxed', 'unreleased', 'unrelenting', 'unreliable',
    'unrelieved', 'unremarked', 'unremedied', 'unremembered', 'unremitted', 'unremitting', 'unremoved',
    'unrenewed', 'unrented', 'unrepaid', 'unrepaired', 'unrepealed', 'unrepeated', 'unrepentant',
    'unrepented', 'unreported', 'unrepressed', 'unreproved', 'unrequited', 'unrescued', 'unreserved',
    'unresigned', 'unresisted', 'unresisting', 'unresolved', 'unrespected', 'unresponsive', 'unrest',
    'unrested', 'unrestored', 'unrestrained', 'unrestricted', 'unretained', 'unretarded', 'unretired',
    'unretracted', 'unretrieved', 'unreturned', 'unrevealed', 'unrevenged', 'unreversed', 'unreviewed',
    'unrevised', 'unrevived', 'unrevoked', 'unrewarded', 'unrhymed', 'unribbed', 'unridden',
    'unriddled', 'unrig', 'unrigged', 'unrighteous', 'unrimed', 'unringed', 'unrinsed',
    'unripe', 'unripened', 'unrisen', 'unrivaled', 'unrivet', 'unrobed', 'unroll',
    'unromantic', 'unroofed', 'unrooted', 'unroped', 'unrounded', 'unroused', 'unrouted',
    'unruffled', 'unruled', 'unruly', 'unsaddle', 'unsafe', 'unsafely', 'unsaid',
    'unsalable', 'unsalted', 'unsampled', 'unsanctified', 'unsanctioned', 'unsanded', 'unsanitary',
    'unsated', 'unsatisfied', 'unsaturated', 'unsaved', 'unsavory', 'unsawed', 'unsawn',
    'unsay', 'unscaled', 'unscathed', 'unscented', 'unscheduled', 'unschooled', 'unscientific',
    'unscorched', 'unscored', 'unscoured', 'unscrambling', 'unscraped', 'unscratched', 'unscreened',
    'unscrew', 'unscripted', 'unscrupulous', 'unsculpted', 'unseal', 'unsealed', 'unseamed',
    'unsearched', 'unseasonable', 'unseasoned', 'unseat', 'unseated', 'unseaworthy', 'unseconded',
    'unseeded', 'unseeing', 'unseemly', 'unseen', 'unseized', 'unselected', 'unselfish',
    'unsent', 'unserved', 'unserviceable', 'unset', 'unsettle', 'unsettled', 'unsewn',
    'unshackle', 'unshaded', 'unshaken', 'unshaped', 'unshapely', 'unshared', 'unshaved',
    'unshaven', 'unsheathe', 'unshed', 'unshelled', 'unsheltered', 'unshielded', 'unshifted',
    'unshod', 'unshorn', 'unshrinking', 'unshrunk', 'unshuttered', 'unsifted', 'unsighted',
    'unsightly', 'unsigned', 'unsilenced', 'unsinged', 'unsinkable', 'unsized', 'unskimmed',
    'unskilled', 'unskillful', 'unslaked', 'unslashed', 'unsliced', 'unslipped', 'unslit',
    'unsmirched', 'unsmoked', 'unsmoothed', 'unsmudged', 'unsnap', 'unsnarl', 'unsnatched',
    'unsoaked', 'unsoaped', 'unsociable', 'unsocial', 'unsoiled', 'unsold', 'unsolder',
    'unsoldierly', 'unsolicited', 'unsolved', 'unsorted', 'unsought', 'unsound', 'unsoundly',
    'unsoured', 'unsowed', 'unsown', 'unsparing', 'unsparked', 'unspeakable', 'unspecified',
    'unspectacular', 'unspent', 'unspiced', 'unspilled', 'unspilt', 'unsplit', 'unspoiled',
    'unspoilt', 'unspoken', 'unsponsored', 'unsporting', 'unspotted', 'unsprung', 'unspun',
    'unstable', 'unstably', 'unstack', 'unstaffed', 'unstaged', 'unstained', 'unstamped',
    'unstarched', 'unstated', 'unstatesmanlike', 'unsteadily', 'unsteady', 'unsteamed', 'unsteeped',
    'unsteered', 'unsterile', 'unstick', 'unstiffened', 'unstifled', 'unstinted', 'unstinting',
    'unstirred', 'unstitch', 'unstocked', 'unstop', 'unstoppable', 'unstopped', 'unstored',
    'unstrained', 'unstrap', 'unstratified', 'unstressed', 'unstretched', 'unstriped', 'unstripped',
    'unstrung', 'unstuck', 'unstudied', 'unstuffed', 'unstung', 'unsubdued', 'unsubmitted',
    'unsubsidized', 'unsubstantial', 'unsubstantiated', 'unsubtle', 'unsuccessful', 'unsugared', 'unsuitable',
    'unsuited', 'unsullied', 'unsung', 'unsunk', 'unsupervised', 'unsupplied', 'unsupported',
    'unsuppressed', 'unsure', 'unsurfaced', 'unsurpassed', 'unsurprised', 'unsurveyed', 'unsuspected',
    'unsuspecting', 'unsuspicious', 'unsustained', 'unswayed', 'unsweetened', 'unswept', 'unswerving',
    'unsworn', 'unsymmetrical', 'unsympathetic', 'unsystematic', 'untack', 'untacked', 'untactful',
    'untagged', 'untainted', 'untaken', 'untalented', 'untamed', 'untangle', 'untanned',
    'untaped', 'untapped', 'untarnished', 'untasked', 'untasted', 'untaught', 'untaxed',
    'unteachable', 'untempered', 'untenable', 'untenanted', 'untended', 'unterrified', 'untested',
    'untether', 'unthanked', 'unthankful', 'unthawed', 'unthinkable', 'unthinking', 'unthought',
    'unthread', 'unthrifty', 'untidily', 'untidy', 'untie', 'untied', 'until',
    'untilled', 'untimed', 'untimely', 'untinged', 'untinted', 'untired', 'untiring',
    'untitled', 'unto', 'untold', 'untoward', 'untraceable', 'untraced', 'untracked',
    'untrained', 'untrampled', 'untrapped', 'untreated', 'untried', 'untrimmed', 'untrod',
    'untrodden', 'untroubled', 'untrue', 'untruly', 'untruss', 'untrusted', 'untrusty',
    'untruth', 'untruthful', 'untuck', 'untufted', 'untuned', 'unturned', 'untutored',
    'untwist', 'untyped', 'unusable', 'unused', 'unusual', 'unusually', 'unuttered',
    'unvalued', 'unvaried', 'unvarnished', 'unvarying', 'unveil', 'unveiled', 'unvented',
    'unverified', 'unversed', 'unvexed', 'unviewed', 'unvisited', 'unvoiced', 'unvoted',
    'unvouched', 'unvowed', 'unwaked', 'unwalled', 'unwanted', 'unwarily', 'unwarmed',
    'unwarned', 'unwarped', 'unwarranted', 'unwary', 'unwashed', 'unwatched', 'unwatered',
    'unwavering', 'unwaxed', 'unweaned', 'unwearable', 'unwearied', 'unwearying', 'unweathered',
    'unweave', 'unwed', 'unwedded', 'unweeded', 'unweighed', 'unwelcome', 'unwelded',
    'unwell', 'unwept', 'unwetted', 'unwhipped', 'unwholesome', 'unwieldy', 'unwifely',
    'unwilled', 'unwilling', 'unwind', 'unwinged', 'unwinking', 'unwinning', 'unwiped',
    'unwired', 'unwise', 'unwisely', 'unwished', 'unwitting', 'unwived', 'unwonted',
    'unwooded', 'unwooed', 'unworkable', 'unworked', 'unworldly', 'unworn', 'unworried',
    'unworthy', 'unwound', 'unwounded', 'unwoven', 'unwrap', 'unwrinkled', 'unwritten',
    'unwrought', 'unwrung', 'unyielding', 'unyoke', 'unzip', 'upbeat', 'upbraid',
    'upbringing', 'upcast', 'upcoming', 'update', 'updraft', 'upend', 'upgrade',
    'upgrowth', 'upheaval', 'upheld', 'uphill', 'uphold', 'upholder', 'upholster',
    'upkeep', 'upland', 'uplift', 'uplink', 'upload', 'upmost', 'upon',
    'upper', 'uppercut', 'uppercase', 'uppermost', 'uppish', 'uppity', 'upraise',
    'upright', 'uprise', 'uprising', 'upriver', 'uproar', 'uproot', 'upset',
    'upshot', 'upside', 'upsilon', 'upstage', 'upstairs', 'upstand', 'upstart',
    'upstate', 'upstream', 'upstroke', 'upsurge', 'upsweep', 'upswell', 'upswept',
    'upswing', 'uptake', 'upthrust', 'uptick', 'uptight', 'uptilt', 'uptime',
    'uptown', 'uptrend', 'upturn', 'upward', 'upwards', 'upwind', 'uranium',
    'uranus', 'urban', 'urbane', 'urbanely', 'urbanite', 'urbanize', 'urchin',
    'urea', 'uremia', 'ureter', 'urethra', 'urge', 'urgency', 'urgent',
    'urgently', 'uric', 'urinal', 'urinary', 'urinate', 'urine', 'urn',
    'urology', 'ursine', 'usable', 'usably', 'usage', 'use', 'useful',
    'usefully', 'useless', 'user', 'usher', 'usual', 'usually', 'usurer',
    'usurious', 'usurp', 'usurper', 'usury', 'utensil', 'uterine', 'uterus',
    'utility', 'utilize', 'utmost', 'utopia', 'utopian', 'utter', 'utterly',
    'uvula', 'uvular', 'uxorious', 'vac', 'vacancy', 'vacant', 'vacantly',
    'vacate', 'vacation', 'vaccine', 'vacuity', 'vacuous', 'vacuum', 'vade',
    'vagabond', 'vagary', 'vagina', 'vaginal', 'vagrancy', 'vagrant', 'vague',
    'vaguely', 'vagus', 'vain', 'vainglory', 'vainly', 'valance', 'vale',
    'valence', 'valency', 'valet', 'valiant', 'valid', 'validate', 'validity',
    'validly', 'valise', 'valium', 'valley', 'valor', 'valorous', 'valuable',
    'valuably', 'value', 'valued', 'valuer', 'valve', 'valved', 'valvular',
    'vamoose', 'vamp', 'vampire', 'vampiric', 'vampy', 'van', 'vanadium',
    'vandal', 'vandyke', 'vane', 'vanguard', 'vanilla', 'vanish', 'vanity',
    'vanquish', 'vantage', 'vapid', 'vapidity', 'vapidly', 'vapor', 'vaporize',
    'vaporous', 'vapory', 'vaquero', 'variable', 'variably', 'variance', 'variant',
    'variate', 'varied', 'variegate', 'varietal', 'variety', 'variform', 'variola',
    'variorum', 'various', 'varlet', 'varmint', 'varnish', 'varsity', 'vary',
    'varying', 'vascular', 'vase', 'vaseline', 'vassal', 'vast', 'vastly',
    'vastness', 'vat', 'vatic', 'vatican', 'vaudeville', 'vault', 'vaulted',
    'vaulter', 'vaulting', 'vaunt', 'vaunted', 'veal', 'vector', 'veda',
    'vedic', 'veep', 'veer', 'veg', 'vegan', 'veggie', 'vehemence',
    'vehement', 'vehicle', 'veil', 'veiled', 'veiling', 'vein', 'veined',
    'veining', 'veiny', 'velar', 'velcro', 'veld', 'veldt', 'vellum',
    'veloce', 'velocity', 'velour', 'velours', 'velvet', 'velvety', 'venal',
    'venality', 'venally', 'venation', 'vend', 'vendee', 'vender', 'vendetta',
    'vending', 'vendor', 'veneer', 'venerate', 'venereal', 'venery', 'venetian',
    'vengeful', 'venial', 'venison', 'venom', 'venomous', 'venous', 'vent',
    'vented', 'venter', 'ventilate', 'ventral', 'ventricle', 'venture', 'venturer',
    'venue', 'venus', 'veracity', 'veranda', 'verandah', 'verb', 'verbal',
    'verbally', 'verbatim', 'verbena', 'verbiage', 'verbose', 'verdancy', 'verdant',
    'verdict', 'verdigris', 'verdure', 'verge', 'verger', 'verify', 'verily',
    'verismo', 'verity', 'verjuice', 'vermeil', 'vermicelli', 'vermin', 'vermouth',
    'vernier', 'veronica', 'verruca', 'versant', 'verse', 'versed', 'versicle',
    'versify', 'version', 'verso', 'verst', 'versus', 'vert', 'vertebra',
    'vertex', 'vertical', 'vertigo', 'vervain', 'verve', 'very', 'vesica',
    'vesical', 'vesicle', 'vesper', 'vespers', 'vessel', 'vest', 'vestal',
    'vested', 'vestige', 'vestment', 'vestry', 'vesture', 'vet', 'vetch',
    'veteran', 'veto', 'vex', 'vexation', 'vexed', 'vexing', 'via',
    'viable', 'viably', 'viaduct', 'vial', 'viand', 'viands', 'vibe',
    'vibes', 'vibrancy', 'vibrant', 'vibrate', 'vibrato', 'vibrator', 'vicar',
    'vicarage', 'vicarious', 'vice', 'viceroy', 'vicinage', 'vicinity', 'vicious',
    'victim', 'victor', 'victoria', 'victory', 'victual', 'vicuna', 'video',
    'vie', 'viewer', 'viewing', 'viewless', 'vigil', 'vigilant', 'vignette',
    'vigor', 'vigorous', 'viking', 'vile', 'vilely', 'vileness', 'vilify',
    'villa', 'village', 'villager', 'villain', 'villainy', 'villein', 'villi',
    'villus', 'vim', 'vina', 'vincible', 'vine', 'vinegar', 'vinegary',
    'vinery', 'vineyard', 'vino', 'vinous', 'vintage', 'vintner', 'vinyl',
    'viol', 'viola', 'violable', 'violate', 'violator', 'violence', 'violent',
    'violet', 'violin', 'violist', 'viper', 'viperous', 'virago', 'viral',
    'vireo', 'virgin', 'virginal', 'virgo', 'virile', 'virility', 'virology',
    'virtual', 'virtue', 'virtuoso', 'virtuous', 'virulent', 'virus', 'visa',
    'visage', 'viscera', 'visceral', 'viscid', 'viscose', 'viscount', 'viscous',
    'vise', 'vishnu', 'visible', 'visibly', 'vision', 'visit', 'visitant',
    'visitor', 'visor', 'vista', 'visual', 'visually', 'vital', 'vitality',
    'vitalize', 'vitally', 'vitals', 'vitamin', 'vitiate', 'vitreous', 'vitrify',
    'vitriol', 'viva', 'vivace', 'vivacity', 'vivaldi', 'viva', 'vivid',
    'vividly', 'vivify', 'vixen', 'vixenish', 'vizier', 'vizor', 'vocal',
    'vocalic', 'vocalist', 'vocalize', 'vocally', 'vocation', 'vocative', 'vodka',
    'vogue', 'voguish', 'voice', 'voiced', 'voiceless', 'void', 'voidable',
    'voile', 'volatile', 'volcanic', 'volcano', 'vole', 'volition', 'volley',
    'volt', 'voltage', 'voltaic', 'volte', 'voluble', 'volubly', 'volume',
    'volute', 'vomit', 'voodoo', 'voracity', 'vortex', 'vortices', 'votary',
    'vote', 'voter', 'voting', 'votive', 'vouch', 'voucher', 'vouchsafe',
    'vow', 'vowel', 'voyage', 'voyager', 'voyeur', 'vulcan', 'vulgar',
    'vulgarly', 'vulgate', 'vulpine', 'vulture', 'vulva', 'vying', 'wacky',
    'wad', 'wadding', 'waddle', 'wade', 'wader', 'wadi', 'wading',
    'wafer', 'waffle', 'waft', 'wag', 'wage', 'wager', 'waggery',
    'waggish', 'waggle', 'wagon', 'wagoner', 'waif', 'wail', 'wailer',
    'wain', 'wainscot', 'waist', 'wait', 'waiter', 'waiting', 'waitress',
    'waive', 'waiver', 'wake', 'wakeful', 'waken', 'waker', 'waking',
    'wale', 'walk', 'walkaway', 'walker', 'walking', 'walkout', 'walkover',
    'walkup', 'walkway', 'wall', 'wallaby', 'walled', 'wallet', 'walleye',
    'wallop', 'wallow', 'walnut', 'walrus', 'waltz', 'waltzer', 'wampum',
    'wan', 'wand', 'wander', 'wanderer', 'wane', 'wangle', 'wangler',
    'wanly', 'wannabe', 'wanness', 'want', 'wanting', 'wanton', 'wantonly',
    'wapiti', 'war', 'warble', 'warbler', 'ward', 'warden', 'warder',
    'wardrobe', 'wardroom', 'ware', 'wares', 'warfare', 'warhead', 'warhorse',
    'warily', 'wariness', 'warlike', 'warlock', 'warlord', 'warm', 'warmer',
    'warmish', 'warmly', 'warmth', 'warmup', 'warn', 'warning', 'warp',
    'warpath', 'warrant', 'warranty', 'warren', 'warrior', 'warship', 'wart',
    'warthog', 'wartime', 'warty', 'wary', 'was', 'wash', 'washable',
    'washbowl', 'washday', 'washed', 'washer', 'washing', 'washout', 'washrag',
    'washroom', 'washtub', 'washy', 'wasp', 'waspish', 'wassail', 'wastage',
    'waste', 'wasted', 'wasteful', 'waster', 'wastrel', 'watch', 'watcher',
    'watchful', 'watchman', 'water', 'waterbed', 'watered', 'waterer', 'watery',
    'watt', 'wattage', 'wattle', 'wattled', 'wave', 'waved', 'wavelet',
    'waver', 'waverer', 'wavering', 'wavily', 'wavy', 'wax', 'waxed',
    'waxen', 'waxer', 'waxing', 'waxwing', 'waxwork', 'waxy', 'way',
    'waybill', 'wayfarer', 'waylay', 'wayside', 'wayward', 'weak', 'weaken',
    'weaker', 'weakfish', 'weakling', 'weakly', 'weakness', 'weal', 'wealth',
    'wealthy', 'wean', 'weapon', 'wear', 'wearable', 'wearer', 'wearily',
    'wearing', 'wearisome', 'weary', 'weasel', 'weather', 'weave', 'weaver',
    'web', 'webbed', 'webbing', 'webfoot', 'wed', 'wedded', 'wedding',
    'wedge', 'wedgie', 'wedlock', 'weed', 'weeder', 'weedy', 'week',
    'weekday', 'weekend', 'weekly', 'ween', 'weenie', 'weeny', 'weep',
    'weeper', 'weeping', 'weepy', 'weevil', 'weft', 'weigh', 'weight',
    'weighted', 'weighty', 'weir', 'weird', 'weirdly', 'weirdo', 'welch',
    'welcome', 'weld', 'welder', 'welding', 'welfare', 'welkin', 'well',
    'wellborn', 'welldone', 'wellhead', 'welling', 'wellness', 'welsh', 'welt',
    'welter', 'wen', 'wench', 'wend', 'went', 'wept', 'were',
    'werewolf', 'wert', 'west', 'westerly', 'western', 'westward', 'wet',
    'wetback', 'wetland', 'wetly', 'wetness', 'wettable', 'wetter', 'wettish',
    'whack', 'whacker', 'whacky', 'whale', 'whaler', 'whaling', 'wham',
    'whammy', 'wharf', 'what', 'whatever', 'whatnot', 'whatsit', 'wheal',
    'wheat', 'wheaten', 'wheedle', 'wheel', 'wheeled', 'wheeler', 'wheeling',
    'wheeze', 'wheezy', 'whelk', 'whelm', 'whelp', 'when', 'whence',
    'whenever', 'where', 'whereas', 'whereat', 'whereby', 'wherein', 'whereof',
    'whereon', 'whereto', 'wherever', 'wherry', 'whet', 'whether', 'whetter',
    'whew', 'whey', 'which', 'whiff', 'whiffle', 'whig', 'while',
    'whilom', 'whilst', 'whim', 'whimper', 'whimsy', 'whin', 'whine',
    'whiner', 'whinny', 'whiny', 'whip', 'whipcord', 'whiplash', 'whipped',
    'whipper', 'whippet', 'whipping', 'whippy', 'whipsaw', 'whir', 'whirl',
    'whirler', 'whirly', 'whirr', 'whisk', 'whisker', 'whiskey', 'whisky',
    'whisper', 'whist', 'whistle', 'whistler', 'whit', 'white', 'whitecap',
    'whitely', 'whiten', 'whitener', 'whiter', 'whitey', 'whither', 'whiting',
    'whitish', 'whitlow', 'whittle', 'whittler', 'whiz', 'whizz', 'who',
    'whoa', 'whodunit', 'whoever', 'whole', 'wholly', 'whom', 'whomever',
    'whoop', 'whoopee', 'whoops', 'whoosh', 'whop', 'whopper', 'whopping',
    'whorl', 'whorled', 'whose', 'whoso', 'why', 'wick', 'wicked',
    'wickedly', 'wicker', 'wicket', 'wide', 'widely', 'widen', 'widener',
    'wider', 'widgeon', 'widget', 'widow', 'widowed', 'widower', 'width',
    'wield', 'wielder', 'wieldy', 'wiener', 'wienie', 'wife', 'wifely',
    'wig', 'wigeon', 'wigged', 'wiggle', 'wiggler', 'wiggly', 'wight',
    'wiglet', 'wigwag', 'wigwam', 'wild', 'wildcat', 'wilder', 'wildfire',
    'wildfowl', 'wildlife', 'wildly', 'wildness', 'wildwood', 'wile', 'wilful',
    'wilily', 'wiliness', 'will', 'willed', 'willful', 'willing', 'willow',
    'willowy', 'willpower', 'willy', 'wilt', 'wily', 'wimp', 'wimple',
    'wimpy', 'win', 'wince', 'winch', 'wind', 'windage', 'windbag',
    'windburn', 'winded', 'winder', 'windfall', 'winding', 'windlass', 'windless',
    'windmill', 'window', 'windpipe', 'windrow', 'windsock', 'windup', 'windward',
    'windy', 'wine', 'winebibber', 'winery', 'wineskin', 'wing', 'wingding',
    'winged', 'winger', 'wingless', 'winglet', 'wingman', 'wingnut', 'wingspan',
    'wingtip', 'wink', 'winker', 'winkle', 'winner', 'winning', 'winnow',
    'wino', 'winsome', 'winter', 'wintery', 'wintry', 'winy', 'wipe',
    'wipeout', 'wiper', 'wire', 'wired', 'wirehair', 'wireless', 'wiretap',
    'wireworm', 'wirily', 'wiring', 'wiry', 'wisdom', 'wise', 'wiseacre',
    'wisecrack', 'wisely', 'wiser', 'wish', 'wishbone', 'wisher', 'wishful',
    'wisp', 'wispy', 'wistaria', 'wisteria', 'wistful', 'wit', 'witch',
    'witchery', 'witching', 'with', 'withal', 'withdraw', 'withe', 'wither',
    'withers', 'withheld', 'withhold', 'within', 'without', 'withstand', 'witless',
    'witness', 'witted', 'wittily', 'witting', 'witty', 'wive', 'wives',
    'wizard', 'wizardry', 'wizen', 'wizened', 'woad', 'wobble', 'wobbler',
    'wobbly', 'woe', 'woebegone', 'woeful', 'woefully', 'wok', 'woke',
    'woken', 'wold', 'wolf', 'wolfhound', 'wolfish', 'wolfram', 'woman',
    'womanish', 'womanize', 'womanly', 'womb', 'wombat', 'women', 'won',
    'wonder', 'wondrous', 'wonk', 'wonky', 'wont', 'wonted', 'woo',
    'wood', 'woodbine', 'woodbox', 'woodchop', 'woodcock', 'woodcut', 'wooded',
    'wooden', 'woodenly', 'woodland', 'woodlark', 'woodlot', 'woodman', 'woodpile',
    'woodruff', 'woodshed', 'woodsman', 'woodsy', 'woodwind', 'woodwork', 'woodworm',
    'woody', 'wooer', 'woof', 'woofer', 'wool', 'woolen', 'woolens',
    'woollen', 'woolly', 'wooly', 'woozily', 'woozy', 'wop', 'word',
    'wordage', 'wordbook', 'worded', 'wordily', 'wording', 'wordless', 'wordplay',
    'wordy', 'wore', 'work', 'workable', 'workaday', 'workbag', 'workbench',
    'workbook', 'workbox', 'workday', 'worked', 'worker', 'workfare', 'workfolk',
    'workforce', 'working', 'workless', 'workload', 'workman', 'workout', 'workroom',
    'workshop', 'worktop', 'workweek', 'world', 'worldly', 'worm', 'wormhole',
    'wormwood', 'wormy', 'worn', 'worried', 'worrier', 'worry', 'worse',
    'worsen', 'worship', 'worst', 'worsted', 'wort', 'worth', 'worthy',
    'would', 'wound', 'wove', 'woven', 'wow', 'wrack', 'wraith',
    'wrangle', 'wrangler', 'wrap', 'wrapped', 'wrapper', 'wrapping', 'wrasse',
    'wrath', 'wrathful', 'wreak', 'wreath', 'wreathe', 'wreck', 'wreckage',
    'wrecker', 'wren', 'wrench', 'wrest', 'wrestle', 'wrestler', 'wretch',
    'wretched', 'wriggle', 'wriggler', 'wriggly', 'wright', 'wring', 'wringer',
    'wrinkle', 'wrinkly', 'wrist', 'wristlet', 'writ', 'write', 'writer',
    'writhe', 'writing', 'written', 'wrong', 'wrongdoer', 'wrongful', 'wrongly',
    'wrote', 'wroth', 'wrought', 'wrung', 'wry', 'wryly', 'wryneck',
    'wryness', 'wurst', 'wuss', 'wussy', 'wyvern', 'xanthic', 'xanthine',
    'xebec', 'xenon', 'xerox', 'xylem', 'xylophone', 'yacht', 'yachter',
    'yachting', 'yachtsman', 'yahoo', 'yahweh', 'yak', 'yam', 'yammer',
    'yank', 'yankee', 'yap', 'yard', 'yardage', 'yardarm', 'yardbird',
    'yardstick', 'yarmulke', 'yarn', 'yarrow', 'yashmak', 'yataghan', 'yaw',
    'yawl', 'yawn', 'yawner', 'yawning', 'yawp', 'yaws', 'yea',
    'yeah', 'year', 'yearbook', 'yearling', 'yearly', 'yearn', 'yearning',
    'yeast', 'yeasty', 'yegg', 'yell', 'yellow', 'yellowed', 'yellowish',
    'yellowy', 'yelp', 'yen', 'yeoman', 'yeomanry', 'yep', 'yes',
    'yeshiva', 'yester', 'yet', 'yeti', 'yew', 'yiddish', 'yield',
    'yielding', 'yikes', 'yip', 'yippee', 'yodel', 'yodeler', 'yoga',
    'yogi', 'yogurt', 'yoke', 'yokel', 'yolk', 'yom', 'yon',
    'yonder', 'yoni', 'yoo', 'yore', 'yorker', 'you', 'young',
    'younger', 'youngish', 'your', 'yours', 'yourself', 'youth', 'youthful',
    'yowl', 'yoyo', 'ytterbium', 'yttrium', 'yuan', 'yucca', 'yuck',
    'yucky', 'yule', 'yuletide', 'yum', 'yummy', 'yup', 'yuppie',
    'yurt', 'zany', 'zap', 'zapper', 'zarf', 'zeal', 'zealot',
    'zealotry', 'zealous', 'zebra', 'zebu', 'zed', 'zee', 'zeitgeist',
    'zen', 'zenana', 'zenith', 'zephyr', 'zeppelin', 'zero', 'zest',
    'zestful', 'zesty', 'zeta', 'zeugma', 'zibeline', 'zig', 'zigzag',
    'zilch', 'zillion', 'zinc', 'zine', 'zing', 'zinger', 'zingy',
    'zinnia', 'zion', 'zionism', 'zionist', 'zip', 'zipper', 'zippy',
    'zircon', 'zither', 'ziti', 'zloty', 'zodiac', 'zodiacal', 'zombi',
    'zombie', 'zonal', 'zonally', 'zone', 'zoned', 'zonk', 'zonked',
    'zoo', 'zoology', 'zoom', 'zoonosis', 'zoophyte', 'zoot', 'zoril',
    'zouave', 'zounds', 'zucchini', 'zwieback', 'zygoma', 'zygote', 'zygotic',
    'zymase', 'zymology', 'zymotic', 'zymurgy',
  ])
);

export type RngFn = () => number;

function pickRandom<T>(list: readonly T[], rng: RngFn, exclude?: T): T {
  if (list.length <= 1) return list[0];
  let candidate = list[Math.floor(rng() * list.length)];
  if (exclude !== undefined && candidate === exclude) {
    candidate = list[(list.indexOf(candidate) + 1) % list.length];
  }
  return candidate;
}

/**
 * Ranks keys by composite weakness score combining error rate and avg latency.
 * Only considers keys with at least 2 recorded attempts.
 */
export function rankWeakKeys(
  keyStats: Record<string, AggregateKeyStat>,
  limit = 6
): string[] {
  const scored: { key: string; score: number }[] = [];

  for (const stat of Object.values(keyStats)) {
    if (stat.key === ' ' || stat.attempts < 2) continue;
    const errorRate = stat.errors / stat.attempts;
    const avgMs =
      stat.latencySamples > 0 ? stat.totalLatencyMs / stat.latencySamples : 180;
    // Composite score: errors weigh heavily, slow latency above 140ms adds weight,
    // rehab-focus keys get a subtle tie-break boost.
    const latencyFactor = Math.max(0, (avgMs - 130) / 180);
    const rehabBonus = isRehabFocusKey(stat.key) ? 0.12 : 0;
    const score = errorRate * 2.4 + latencyFactor + rehabBonus;
    scored.push({ key: stat.key, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const genuineWeak = scored.filter((s) => s.score >= 0.25);
  const selected = genuineWeak.length > 0 ? genuineWeak : scored;
  return selected.slice(0, limit).map((s) => s.key);
}

export interface DrillGenerationOptions {
  language?: AppLanguage;
  polishDiacritics?: boolean;
}

/**
 * Generates a targeted drill sequence for the selected rehabilitation mode.
 * Supports English and Polish (with Polish diacritics OFF = naturally accent-free Polish words,
 * or ON = mixed natural Polish words with ą, ć, ę, ł, ń, ó, ś, ź, ż).
 * Supports an optional deterministic RNG for reproducible unit tests.
 */
export function generateDrill(
  mode: DrillMode,
  wordCount: number,
  keyStats: Record<string, AggregateKeyStat> = {},
  rng: RngFn = Math.random,
  options: DrillGenerationOptions = {}
): DrillPackResult {
  const language: AppLanguage = options.language ?? 'en';
  const polishDiacritics = language === 'pl' ? Boolean(options.polishDiacritics) : false;

  const tokens: string[] = [];
  let lastToken: string | undefined;

  if (mode === 'left-reanchor') {
    for (let i = 0; i < wordCount; i++) {
      // Alternate between ~40% anchor patterns and ~60% real left-pinky-heavy words
      const usePattern = i % 5 === 0 || i % 5 === 2;
      let pool: string[];
      if (language === 'pl') {
        if (usePattern) {
          pool =
            polishDiacritics && i % 2 === 0
              ? PL_LEFT_REANCHOR_PATTERNS_DIACRITICS
              : PL_LEFT_REANCHOR_PATTERNS_PLAIN;
        } else {
          pool =
            polishDiacritics && i % 3 !== 0
              ? PL_LEFT_REANCHOR_WORDS_DIACRITICS
              : PL_LEFT_REANCHOR_WORDS_PLAIN;
        }
      } else {
        pool = usePattern ? LEFT_REANCHOR_PATTERNS : LEFT_REANCHOR_WORDS;
      }
      const next = pickRandom(pool, rng, lastToken);
      tokens.push(next);
      lastToken = next;
    }

    return {
      text: tokens.join(' '),
      tokens,
      mode,
      focusLabel: getFocusLabel(mode, language, polishDiacritics),
      targetKeys: polishDiacritics
        ? ['a', 'z', 's', 'w', 'x', 'f', 'ą', 'ś', 'ż', 'ź', 'ę', 'ć']
        : ['a', 'q', 'z', 's', 'w', 'x', 'f'],
    };
  }

  if (mode === 'right-anti-index') {
    for (let i = 0; i < wordCount; i++) {
      // ~40% rapid index-to-outer rolls, ~60% real right-hand heavy words
      const useRoll = i % 5 === 0 || i % 5 === 3;
      let pool: string[];
      if (language === 'pl') {
        if (useRoll) {
          pool =
            polishDiacritics && i % 2 === 0
              ? PL_RIGHT_ANTI_INDEX_PATTERNS_DIACRITICS
              : PL_RIGHT_ANTI_INDEX_PATTERNS_PLAIN;
        } else {
          pool =
            polishDiacritics && i % 3 !== 0
              ? PL_RIGHT_ANTI_INDEX_WORDS_DIACRITICS
              : PL_RIGHT_ANTI_INDEX_WORDS_PLAIN;
        }
      } else {
        pool = useRoll ? RIGHT_ANTI_INDEX_PATTERNS : RIGHT_ANTI_INDEX_WORDS;
      }
      const next = pickRandom(pool, rng, lastToken);
      tokens.push(next);
      lastToken = next;
    }

    return {
      text: tokens.join(' '),
      tokens,
      mode,
      focusLabel: getFocusLabel(mode, language, polishDiacritics),
      targetKeys: polishDiacritics
        ? ['j', 'k', 'l', ';', 'u', 'i', 'o', 'p', 'n', 'm', 'ł', 'ó', 'ń']
        : ['j', 'k', 'l', ';', 'u', 'i', 'o', 'p', 'n', 'm', ',', '.'],
    };
  }

  if (mode === 'balanced-rehab') {
    for (let i = 0; i < wordCount; i++) {
      let pool: string[];
      if (language === 'pl') {
        pool =
          polishDiacritics && i % 5 !== 0 && i % 5 !== 3
            ? PL_BALANCED_WORDS_DIACRITICS
            : PL_BALANCED_WORDS_PLAIN;
      } else {
        pool = BALANCED_REHAB_WORDS;
      }
      const next = pickRandom(pool, rng, lastToken);
      tokens.push(next);
      lastToken = next;
    }

    return {
      text: tokens.join(' '),
      tokens,
      mode,
      focusLabel: getFocusLabel(mode, language, polishDiacritics),
      targetKeys: polishDiacritics
        ? ['a', 'z', 'o', 'l', 'p', 'ą', 'ż', 'ł', 'ó', 'ś']
        : ['a', 'q', 'z', 'o', 'l', '.', 'p', ';'],
    };
  }

  // Mode 4: Adaptive Weakness Mode
  const rawWeakKeys = rankWeakKeys(keyStats, 5);
  // Respect diacritics OFF by folding any tracked diacritic weak keys back to their base key
  const weakKeys = Array.from(
    new Set(
      rawWeakKeys.map((k) =>
        !polishDiacritics && isPolishDiacritic(k) ? getBaseKeyForChar(k) : k
      )
    )
  );

  if (weakKeys.length === 0) {
    // Graceful starter mix emphasizing both core rehab habits until real telemetry exists
    const starterPool =
      language === 'pl'
        ? polishDiacritics
          ? [
              ...PL_LEFT_REANCHOR_WORDS_DIACRITICS.slice(0, 12),
              ...PL_RIGHT_ANTI_INDEX_WORDS_DIACRITICS.slice(0, 14),
              ...PL_BALANCED_WORDS_DIACRITICS.slice(0, 12),
              ...PL_BALANCED_WORDS_PLAIN.slice(0, 10),
            ]
          : [
              ...PL_LEFT_REANCHOR_WORDS_PLAIN.slice(0, 12),
              ...PL_RIGHT_ANTI_INDEX_WORDS_PLAIN.slice(0, 14),
              ...PL_BALANCED_WORDS_PLAIN.slice(0, 12),
            ]
        : [
            ...LEFT_REANCHOR_WORDS.slice(0, 12),
            ...RIGHT_ANTI_INDEX_WORDS.slice(0, 14),
            ...BALANCED_REHAB_WORDS.slice(0, 12),
          ];

    for (let i = 0; i < wordCount; i++) {
      const next = pickRandom(starterPool, rng, lastToken);
      tokens.push(next);
      lastToken = next;
    }
    return {
      text: tokens.join(' '),
      tokens,
      mode,
      focusLabel: getFocusLabel(mode, language, polishDiacritics, undefined, true),
      targetKeys: ['a', 'q', 'z', 'k', 'l', ';', 'o', 'p'],
      usedAdaptiveFallback: true,
    };
  }

  const weakSet = new Set(weakKeys);
  const priorityWeakSet = new Set(weakKeys.slice(0, 3));
  const punctuationWeak = weakKeys.filter((k) => [';', ',', '.', '/', "'"].includes(k));
  const letterWeak = weakKeys.filter((k) => !punctuationWeak.includes(k));

  const lexicon =
    language === 'pl'
      ? polishDiacritics
        ? PL_ADAPTIVE_LEXICON_DIACRITICS
        : PL_ADAPTIVE_LEXICON_PLAIN
      : ADAPTIVE_LEXICON;

  // Prefer words containing the top weakest keys (especially multiple hits) so common keys don't drown out bottlenecks
  const priorityHighDensityWords: string[] = [];
  const prioritySingleWords: string[] = [];
  const highDensityWords: string[] = [];
  const singleHitWords: string[] = [];

  for (const word of lexicon) {
    let totalHits = 0;
    let priorityHits = 0;
    for (const ch of word) {
      if (weakSet.has(ch)) totalHits++;
      if (priorityWeakSet.has(ch)) priorityHits++;
    }
    if (priorityHits >= 1 && totalHits >= 2) {
      priorityHighDensityWords.push(word);
    } else if (priorityHits >= 1) {
      prioritySingleWords.push(word);
    } else if (totalHits >= 2) {
      highDensityWords.push(word);
    } else if (totalHits === 1) {
      singleHitWords.push(word);
    }
  }

  // Build focused 2-3 character drills pairing weak keys with home-row anchors
  const microDrills: string[] = [];
  for (let i = 0; i < weakKeys.length; i++) {
    const k = weakKeys[i];
    const partner = weakKeys[(i + 1) % weakKeys.length];
    const finger = getFingerForKey(k);
    const isLeftHand = finger.startsWith('left-');
    const anchor = isLeftHand ? 'f' : 'j';
    microDrills.push(`${k}${anchor}${k}`);
    microDrills.push(`${anchor}${k}${partner}`);
    if (punctuationWeak.includes(k)) {
      microDrills.push(`j${k}l${k}`);
    }
  }

  const priorityPool =
    priorityHighDensityWords.length >= 6
      ? priorityHighDensityWords
      : [...priorityHighDensityWords, ...prioritySingleWords];

  const wordPool =
    priorityPool.length >= 6
      ? priorityPool
      : highDensityWords.length >= 6
        ? [...priorityPool, ...highDensityWords]
        : [...priorityPool, ...highDensityWords, ...singleHitWords];

  for (let i = 0; i < wordCount; i++) {
    const useMicro =
      (punctuationWeak.length > 0 && i % 4 === 0) ||
      wordPool.length === 0 ||
      (letterWeak.length > 0 && i % 5 === 0);

    const pool = useMicro ? microDrills : wordPool;
    const next = pickRandom(pool, rng, lastToken);
    tokens.push(next);
    lastToken = next;
  }

  const labels = weakKeys.map((k) => getDisplayKeyLabel(k, language)).join(', ');
  return {
    text: tokens.join(' '),
    tokens,
    mode,
    focusLabel: getFocusLabel(mode, language, polishDiacritics, labels, false),
    targetKeys: weakKeys,
    usedAdaptiveFallback: false,
  };
}
