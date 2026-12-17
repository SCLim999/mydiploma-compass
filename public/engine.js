// MyDiploma Compass engine: question bank, selection, scoring and discipline matching.
// Shared by the browser (window.MDC) and the server (require), so the server can re-score submitted answers.
(function (root) {
  'use strict';
  const VERSION = 'qb-1.5.0'; // bump when questions, weights or scoring rules change; stored on every attempt

  const DIMS = [
    { id: 'logical', name: 'Logical reasoning', short: 'Logical', marks: 12 },
    { id: 'computational', name: 'Computational thinking', short: 'Computational', marks: 10 },
    { id: 'numerical', name: 'Numerical reasoning', short: 'Numerical', marks: 8 },
    { id: 'spatial', name: 'Spatial reasoning', short: 'Spatial', marks: 8 },
    { id: 'creative', name: 'Creative problem-solving', short: 'Creative', marks: 6 },
    { id: 'analytical', name: 'Analytical decision-making', short: 'Analytical', marks: 6 },
  ];

  // Aptitude weights (L, C, N, S, Cr, A) are the spec's initial hypotheses: validate with academic staff.
  const w = (l, c, n, s, cr, a) => ({ logical: l, computational: c, numerical: n, spatial: s, creative: cr, analytical: a });
  const DISCIPLINES = [
    { id: 'D1', name: 'Computing & Information Technology', short: 'Computing & IT', icon: '💻', w: w(25, 25, 15, 5, 15, 15), interest: ['I01', 'I02'],
      about: 'Software development, AI, cybersecurity, networking, databases and information systems.' },
    { id: 'D2', name: 'Electrical & Electronic Engineering', short: 'Electrical & Electronic', icon: '🔌', w: w(15, 15, 20, 20, 10, 20), interest: ['I02', 'I03'],
      about: 'Electronics, circuits, robotics, automation and electrical systems.' },
    { id: 'D3', name: 'Mechanical & Manufacturing Engineering', short: 'Mechanical & Manufacturing', icon: '⚙️', w: w(10, 10, 20, 30, 15, 15), interest: ['I04', 'I11'],
      about: 'Machines, product design, manufacturing, mechanics and production.' },
    { id: 'D4', name: 'Business & Management', short: 'Business & Management', icon: '📈', w: w(10, 5, 20, 5, 20, 40), interest: ['I05', 'I10'],
      about: 'Entrepreneurship, marketing, management, operations and administration.' },
    { id: 'D5', name: 'Creative Multimedia & Design', short: 'Creative Multimedia', icon: '🎨', w: w(10, 10, 5, 25, 35, 15), interest: ['I06', 'I12'],
      about: 'Graphic design, animation, multimedia, UI/UX and digital content.' },
    { id: 'D6', name: 'Data Analytics & Information Systems', short: 'Data Analytics', icon: '📊', w: w(20, 20, 25, 5, 10, 20), interest: ['I07', 'I11'],
      about: 'Data analysis, statistics, business intelligence and information management.' },
    { id: 'D7', name: 'Civil & Built Environment', short: 'Civil & Built Environment', icon: '🏗️', w: w(15, 5, 20, 25, 15, 20), interest: ['I08', 'I04'],
      about: 'Construction, architectural technology, infrastructure and building systems.' },
    { id: 'D8', name: 'Applied Science & Technology', short: 'Applied Science', icon: '🔬', w: w(15, 10, 20, 10, 15, 30), interest: ['I09', 'I07'],
      about: 'Laboratory technology, applied science, materials and scientific investigation.' },
  ];

  // The six orders of three blocks; the robot puzzle stores the index of the order chosen.
  const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

  // Cognitive items: answer = index into options (original order). level 1 basic, 2 intermediate, 3 challenging = item weight.
  const q = (id, dim, level, text, options, answer, code) => ({ id, kind: 'cognitive', dim, level, text, options, answer, code });
  // Scenario item: opts = [[text, credit], ...]; answer = the full-credit option.
  const sc = (id, dim, level, text, opts) => ({ id, kind: 'cognitive', dim, level, text,
    options: opts.map((o) => o[0]), credit: opts.map((o) => o[1]), answer: opts.findIndex((o) => o[1] === 1) });
  // Credit 0..1 earned by choosing option v.
  const creditOf = (item, v) => (item.credit ? item.credit[v] : v === item.answer ? 1 : 0);
  const QUESTIONS = [
    // Logical reasoning (9)
    q('Q1', 'logical', 3, 'Find the missing number: 2, 6, 12, 20, 30, ?', ['36', '40', '42', '48'], 2),
    q('Q2', 'logical', 3, 'All robots in a laboratory are machines. Some machines can operate automatically. Which statement is definitely true?',
      ['All robots are machines', 'All machines are robots', 'All robots operate automatically', 'No robots are machines'], 0),
    q('Q3', 'logical', 1, 'Circle → Square → Triangle → Circle → Square → ?', ['Circle', 'Square', 'Triangle'], 2),
    q('Q15', 'logical', 1, 'What comes next? 1, 4, 9, 16, ?', ['20', '25', '30', '36'], 1),
    q('Q16', 'logical', 1, 'A is taller than B, and B is taller than C. Who is the shortest?', ['A', 'B', 'C', 'Cannot tell'], 2),
    q('Q17', 'logical', 2, 'Which one is different?', ['Triangle', 'Square', 'Circle', 'Cube'], 3),
    q('Q18', 'logical', 2, 'Monday, Wednesday, Friday, ?', ['Saturday', 'Sunday', 'Tuesday', 'Thursday'], 1),
    // Spec listed "All computers are laptops" twice; fourth option replaced.
    q('Q19', 'logical', 2, 'All laptops are computers. Which statement must be true?',
      ['All computers are laptops', 'Laptops are computers', 'No computers are laptops', 'Some laptops are not computers'], 1),
    q('Q44', 'logical', 3, 'Ali, Ben, Chen, Dina and Eva stand in a line of five. Ali is in the middle. Ben is directly to Ali\'s left. Chen is at the far right. Dina is not next to Chen. Where is Dina?',
      ['Position 1 (far left)', 'Position 2', 'Position 4', 'Cannot tell'], 0),
    // Computational thinking (9 asked; Q5 and Q20 retired)
    // Q37 replaces the spec's Q4 (same skill, now interactive). New id so stored Q4 answers are not misread.
    // value = index into PERMS of the order the student tapped the blocks; only Move → Turn → Pick up reaches the star.
    { id: 'Q37', kind: 'cognitive', dim: 'computational', level: 2, interactive: 'program',
      text: 'Help the robot get the star ⭐. The robot picks up whatever is directly in front of it. Tap the three blocks in order, then press Run.',
      blocks: ['Move forward', 'Turn right', 'Pick up'], options: PERMS.map((p) => p.map((i) => ['Move forward', 'Turn right', 'Pick up'][i]).join(' → ')), answer: 0 },
    // Q5 and Q20 tested prior coding knowledge (operator precedence, reading code), not thinking. Retired: never asked,
    // kept only so reports saved under earlier versions still score the same. Q38 and Q39 replace them.
    { ...q('Q5', 'computational', 2, 'What does this program display?', ['12', '14', '20', '24'], 1, 'let x = 4;\nlet y = 3;\nconsole.log(x * y + 2);'), retired: true },
    q('Q6', 'computational', 1, 'A program should repeat an instruction five times, but it repeats it only four times. What should you do first?',
      ['Delete the whole program', 'Check the loop condition', 'Change the computer', 'Ignore the problem'], 1),
    { ...q('Q20', 'computational', 3, 'What is the result of 5 + 2 * 3 in a program?', ['21', '11', '15', '10'], 1), retired: true },
    q('Q38', 'computational', 2, 'A robot starts facing north. It turns right, turns right again, then turns left. Which way is it facing now?', ['North', 'East', 'South', 'West'], 1),
    q('Q39', 'computational', 3, 'Start with 3. Repeat these two steps 3 times: double the number, then subtract 1. What is the final number?', ['11', '15', '17', '23'], 2),
    q('Q40', 'computational', 3, 'Four cards lie in a row: 4, 1, 3, 2. You may only swap two cards that are next to each other. What is the fewest swaps needed to put them in order 1, 2, 3, 4?', ['2', '3', '4', '5'], 2),
    q('Q21', 'computational', 1, 'Which programming structure repeats instructions?', ['Loop', 'Variable', 'Output', 'Comment'], 0),
    q('Q22', 'computational', 1, 'What should happen first in a program that calculates a total?', ['Display', 'Input values', 'Print result', 'Close program'], 1),
    q('Q23', 'computational', 2, 'If a condition is false, which programming structure can choose another action?', ['If-else', 'Comment', 'Variable', 'Print'], 0),
    q('Q24', 'computational', 1, 'A robot must visit four rooms. What is a useful first step?', ['Plan the route', 'Move randomly', 'Switch off the robot', 'Ignore the rooms'], 0),
    // Numerical reasoning (8)
    q('Q7', 'numerical', 2, 'A product costs RM200. Its price increases by 10%. What is the new price?', ['RM210', 'RM220', 'RM230', 'RM240'], 1),
    q('Q8', 'numerical', 1, 'What is the next number? 5, 10, 20, 40, ?', ['45', '60', '80', '100'], 2),
    q('Q25', 'numerical', 1, 'What is 25% of 80?', ['10', '15', '20', '25'], 2),
    q('Q26', 'numerical', 2, 'The ratio 3:6 is equivalent to?', ['1:2', '2:3', '3:4', '1:3'], 0),
    q('Q27', 'numerical', 1, 'What is the average of 10, 20 and 30?', ['15', '20', '25', '30'], 1),
    q('Q28', 'numerical', 2, 'A machine produces 5 items per minute. How many items in 8 minutes?', ['13', '35', '40', '45'], 2),
    q('Q41', 'numerical', 3, 'A bag costs RM80. It is sold at 25% off, then a 10% service charge is added to the sale price. What do you pay?', ['RM66', 'RM68', 'RM70', 'RM72'], 0),
    q('Q42', 'numerical', 3, '4 machines make 120 parts in 6 hours. Working at the same rate, how many parts do 6 machines make in 4 hours?', ['80', '100', '120', '180'], 2),
    // Spatial reasoning (7)
    q('Q9', 'spatial', 1, 'A cube has six faces. If you paint all its outside faces, how many faces are painted?', ['4', '5', '6', '8'], 2),
    q('Q10', 'spatial', 1, 'You have four identical square tiles. Which arrangement forms a larger square with no gaps?',
      ['Two tiles in one row', 'Four tiles in a 2 × 2 square', 'Four tiles in a straight line', 'Three tiles together and one separated'], 1),
    q('Q29', 'spatial', 3, 'How many edges does a cube have?', ['6', '8', '12', '16'], 2),
    q('Q30', 'spatial', 2, 'Which object has a circular base and one curved surface?', ['Cube', 'Cone', 'Pyramid', 'Cuboid'], 1),
    q('Q31', 'spatial', 2, 'A square is rotated 90 degrees. What shape is it now?', ['Triangle', 'Rectangle', 'Square', 'Circle'], 2),
    q('Q32', 'spatial', 1, 'Which view shows an object from directly above?', ['Front', 'Side', 'Top', 'Bottom'], 2),
    q('Q43', 'spatial', 3, 'A large cube is made of 27 small cubes (3 × 3 × 3). The outside of the large cube is painted. How many small cubes have exactly two painted faces?', ['6', '8', '12', '24'], 2),
    // Scenario items: every option is plausible; credit[] gives partial credit per option (1 best ... 0 weakest).
    // Creative problem-solving (5)
    sc('Q11', 'creative', 1, 'Your school wants to reduce plastic waste. Which would you do first?', [
      ['Find out where most of the plastic waste comes from, then try a reusable container scheme', 1],
      ['Put up posters asking students to use less plastic', 0.5],
      ['Ban all plastic at the canteen from tomorrow', 0.25],
      ['Add more rubbish bins around the school', 0]]),
    sc('Q12', 'creative', 2, 'You have limited materials to build a bridge for a toy car. What would you do?', [
      ['Sketch a few designs, build small test versions, then improve the strongest', 1],
      ['Copy a famous bridge design and build it carefully', 0.5],
      ['Build one design using all the materials so it is as thick as possible', 0.25],
      ['Ask a friend who is good at building to do it for you', 0]]),
    sc('Q33', 'creative', 2, 'You need to make an information display for a school event. How would you start?', [
      ['Decide what visitors most need to know, then plan a clear layout with headings and pictures', 1],
      ['Choose bright colours and lots of pictures so it catches attention', 0.5],
      ['Include every detail about the event so nothing is missed', 0.25],
      ['Reuse last year\'s display without changes', 0]]),
    sc('Q34', 'creative', 2, 'Your team must make a useful product from recycled materials. What is the best plan?', [
      ['Brainstorm several ideas, choose one, build a quick prototype and test it', 1],
      ['Pick the idea most of the team likes and build the final product straight away', 0.5],
      ['Spend most of the time researching and decide near the deadline', 0.25],
      ['Make something decorative because it is the quickest', 0]]),
    sc('Q45', 'creative', 3, 'You built a simple app idea. Some testers love it, but others get stuck on the first screen. What do you do next?', [
      ['Watch a few testers use it, find where they get stuck, and redesign those parts', 1],
      ['Write a long help guide that explains every screen', 0.5],
      ['Keep it as it is, since some testers already love it', 0.25],
      ['Drop it and start a completely new idea', 0]]),
    // Analytical decision-making (5)
    sc('Q13', 'analytical', 1, 'Your team has RM100 to organise a school event. Which approach is most sensible?', [
      ['List the essential costs, compare prices, then set a budget for each item', 1],
      ['Pay for the most important item first and see how much is left', 0.5],
      ['Split the RM100 equally across all items', 0.25],
      ['Ask for more money before making any plan', 0]]),
    sc('Q14', 'analytical', 2, 'The school computer lab has slow internet. What should you do first?', [
      ['Check whether it is slow on every computer or only some, and at what times', 1],
      ['Restart the router and see whether that fixes it', 0.5],
      ['Ask the internet provider for a faster plan', 0.25],
      ['Replace the slowest computers', 0]]),
    sc('Q35', 'analytical', 2, 'An online shop is getting fewer orders than expected. What should the owner do first?', [
      ['Look at the sales data and customer feedback to find when and why orders dropped', 1],
      ['Check whether competitors have changed their prices', 0.5],
      ['Spend more money on advertising', 0.25],
      ['Lower all prices straight away', 0.25]]),
    sc('Q36', 'analytical', 2, 'A science experiment gives an unexpected result. What is the best next step?', [
      ['Check the method and equipment, then repeat the experiment', 1],
      ['Repeat the experiment exactly the same way once more', 0.5],
      ['Write down the result and report it without checking', 0.25],
      ['Use a classmate\'s result instead', 0]]),
    sc('Q46', 'analytical', 3, 'A factory needs a part. Supplier A charges RM5 each and delivers in 2 weeks. Supplier B charges RM6 each and delivers in 2 days. The factory runs out in 5 days. What is the best plan?', [
      ['Order enough from B to last until A can deliver, and order the rest from A', 1],
      ['Order everything from B because it is faster', 0.5],
      ['Order everything from A because it is cheaper', 0],
      ['Wait and decide when the parts run out', 0]]),
  ];

  const s = (id, kind, text) => ({ id, kind, text });
  const INTEREST = [
    s('I01', 'interest', 'I enjoy creating websites or mobile applications.'),
    s('I02', 'interest', 'I am interested in how computers and networks work.'),
    s('I03', 'interest', 'I enjoy building electronic devices or robots.'),
    s('I04', 'interest', 'I am interested in designing machines and products.'),
    s('I05', 'interest', 'I enjoy running a small business or selling products.'),
    s('I06', 'interest', 'I like creating posters, animations or digital artwork.'),
    s('I07', 'interest', 'I enjoy analysing numbers and discovering patterns in data.'),
    s('I08', 'interest', 'I am interested in buildings, construction and infrastructure.'),
    s('I09', 'interest', 'I enjoy conducting experiments and investigating scientific questions.'),
    s('I10', 'interest', 'I enjoy organising people and managing projects.'),
    s('I11', 'interest', 'I like finding better ways to solve everyday problems.'),
    s('I12', 'interest', 'I enjoy working with digital tools to create something new.'),
  ];
  const READINESS = [
    s('L01', 'readiness', 'I enjoy learning something new even when it is difficult.'),
    s('L02', 'readiness', 'I try different approaches when my first attempt fails.'),
    s('L03', 'readiness', 'I can complete tasks independently.'),
    s('L04', 'readiness', 'I enjoy working with other people to solve problems.'),
    s('L05', 'readiness', 'I am willing to practise regularly to improve my skills.'),
    s('L06', 'readiness', 'I can explain my ideas to other people.'),
  ];
  // Forced-choice pairs: two concrete activities from different diploma areas; value = index of the one chosen.
  // Students who rate every interest statement "Very interested" still have to choose here.
  // P1–P4 show each area once (Quick); P5–P8 show each area a second time against a different partner (Full).
  const PICK_TEXT = 'Which would you rather do?';
  const pr = (id, [a, da], [b, db]) => ({ id, kind: 'pair', text: PICK_TEXT, options: [a, b], d: [da, db] });
  const PAIRS = [
    pr('P1', ['Build a phone app for the school canteen', 'D1'], ['Run a snack stall at a school event', 'D4']),
    pr('P2', ['Wire a sensor that switches on a fan when it gets hot', 'D2'], ['Animate a short video advert', 'D5']),
    pr('P3', ['Design a better school bag on a computer', 'D3'], ['Find patterns in a survey of 500 students', 'D6']),
    pr('P4', ['Plan the layout of a new school hall', 'D7'], ['Test which drink has the most sugar in a lab', 'D8']),
    pr('P5', ['Find out why the home Wi-Fi is slow and fix it', 'D1'], ['Make a chart showing which canteen food sells best', 'D6']),
    pr('P6', ['Program a small robot to follow a line', 'D2'], ['Take apart a bicycle gear to see how it works', 'D3']),
    pr('P7', ['Set prices and a budget for a small online shop', 'D4'], ['Grow plants under different lights and compare them', 'D8']),
    pr('P8', ['Design a poster and logo for a school club', 'D5'], ['Test which bridge shape holds the most weight', 'D7']),
  ];
  const QUICK_PAIRS = 4;
  // Share of an area's interest score that comes from the pairs; the rest comes from the 1–5 ratings.
  const PAIR_WEIGHT = 0.3;

  const SCALE = ['Not interested', 'Slightly interested', 'Neutral', 'Interested', 'Very interested'];
  const SCALE_AGREE = ['Not like me', 'A little like me', 'Somewhat like me', 'Like me', 'Very like me'];

  const ALL = [...QUESTIONS, ...INTEREST, ...PAIRS, ...READINESS];
  const BY_ID = Object.fromEntries(ALL.map((x) => [x.id, x]));

  const STAGES = [
    { id: 'brain', name: 'Brain Power Challenge', icon: '🧠', blurb: 'Solve logic, number and pattern puzzles.', dims: ['logical', 'numerical'] },
    { id: 'tech', name: 'Tech Explorer Challenge', icon: '🤖', blurb: 'Guide robots, order instructions and picture shapes.', dims: ['computational', 'spatial'] },
    { id: 'cb', name: 'Creative & Business Challenge', icon: '💡', blurb: 'Design, decide and manage resources.', dims: ['creative', 'analytical'] },
    { id: 'self', name: 'Discover Yourself', icon: '🧭', blurb: 'Tell us what you enjoy and how you like to learn.', kinds: ['interest', 'readiness'] },
  ];

  // Quick Discovery: 18 cognitive (one easy, medium and hard per skill) + 5 interest ratings + 4 pairs + 3 readiness = 30 items.
  const QUICK = { logical: 3, computational: 3, numerical: 3, spatial: 3, creative: 3, analytical: 3, readiness: 3 };
  // These five interest items between them cover all eight disciplines' interest mapping.
  const QUICK_INTEREST_CORE = ['I02', 'I04', 'I05', 'I06', 'I07'];

  function shuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Takes n items, one difficulty level at a time (2, 1, 3, 2, ...), so a short set is not all easy or all hard.
  function spread(pool, n) {
    const byLevel = [2, 1, 3].map((lv) => pool.filter((x) => x.level === lv)).filter((g) => g.length);
    const out = [];
    for (let i = 0; out.length < n && byLevel.some((g) => g.length); i++) { const g = byLevel[i % byLevel.length]; if (g.length) out.push(g.shift()); }
    return out;
  }

  // Returns { stageId: [item, ...] }; cognitive items get shuffledOptions [{text, i}] where i is the original index.
  function pick(mode, rnd = Math.random) {
    const quick = mode === 'quick';
    const out = {};
    for (const st of STAGES) {
      let items = [];
      if (st.dims) {
        for (const d of st.dims) {
          const pool = shuffle(QUESTIONS.filter((x) => x.dim === d && !x.retired), rnd);
          items.push(...(quick ? spread(pool, QUICK[d]) : pool));
        }
        items = shuffle(items, rnd).map((x) => ({ ...x, shuffledOptions: shuffle(x.options.map((text, i) => ({ text, i })), rnd),
          ...(x.blocks ? { blockOrder: shuffle([1, 2, 0], rnd) } : {}) })); // never start in the solved order
        for (const x of items) if (x.blockOrder && x.blockOrder.join() === '0,1,2') x.blockOrder.reverse();
      } else {
        const interest = quick ? QUICK_INTEREST_CORE.map((id) => BY_ID[id]) : INTEREST;
        const pairs = (quick ? PAIRS.slice(0, QUICK_PAIRS) : PAIRS).map((x) => ({ ...x, shuffledOptions: shuffle(x.options.map((text, i) => ({ text, i })), rnd) }));
        const readiness = quick ? shuffle(READINESS, rnd).slice(0, QUICK.readiness) : READINESS;
        items = [...shuffle(interest, rnd), ...shuffle(pairs, rnd), ...shuffle(readiness, rnd)];
      }
      out[st.id] = items;
    }
    return out;
  }

  // Average of the non-null values, weighted; null when nothing is available.
  function wavg(pairs) {
    let sum = 0, wt = 0;
    for (const [v, k] of pairs) if (v != null) { sum += v * k; wt += k; }
    return wt ? sum / wt : null;
  }
  const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);

  function band(score) {
    if (score >= 80) return 'Strong area to explore';
    if (score >= 65) return 'Good area to explore';
    if (score >= 50) return 'Possible area of interest';
    return 'Less evident match';
  }

  const QUADRANT = {
    'strong-strong': 'Strong aptitude and strong interest: a natural area to explore further.',
    'strong-developing': 'Strong aptitude with developing interest: try a taster activity, you may enjoy it more than you expect.',
    'developing-strong': 'Strong interest with developing aptitude: your interest is a great start, and beginner activities will build the skills.',
    'developing-developing': 'Developing aptitude and interest: keep it on your list as you explore.',
  };

  const SUGGEST = {
    logical: 'Try logic puzzles such as Sudoku, riddles or pattern games.',
    computational: 'Practise beginner programming puzzles, for example block-coding games.',
    numerical: 'Strengthen your maths foundations with short, regular practice.',
    spatial: 'Explore beginner robotics, building kits or a free 3D design app.',
    creative: 'Try a digital design project such as a poster or a short animation.',
    analytical: 'Practise breaking big problems into small steps and checking the evidence.',
  };

  const PROFILES = [
    { name: 'Explorer', meaning: 'Strong across several areas', action: 'Explore multiple disciplines', f: (a) => wavg(DIMS.map((d) => [a.apt[d.id], 1])) },
    { name: 'Analytical Thinker', meaning: 'Strong logical and analytical profile', action: 'Explore Computing, Data or Engineering', f: (a) => wavg([[a.apt.logical, 1], [a.apt.analytical, 1], [a.apt.computational, 1]]) },
    { name: 'Technical Creator', meaning: 'Strong spatial and technical profile', action: 'Explore Engineering', f: (a) => wavg([[a.apt.spatial, 1], [a.apt.numerical, 1], [wavg([[a.int.D2, 1], [a.int.D3, 1]]), 1]]) },
    { name: 'Creative Innovator', meaning: 'Strong creativity and visual profile', action: 'Explore Creative Design', f: (a) => wavg([[a.apt.creative, 1], [a.apt.spatial, 0.5], [a.int.D5, 1]]) },
    { name: 'Business Strategist', meaning: 'Strong decision-making profile', action: 'Explore Business', f: (a) => wavg([[a.apt.analytical, 1], [a.apt.numerical, 0.5], [a.int.D4, 1]]) },
    { name: 'Scientific Explorer', meaning: 'Strong analytical and investigative profile', action: 'Explore Applied Science', f: (a) => wavg([[a.apt.analytical, 1], [a.apt.numerical, 0.5], [a.int.D8, 1]]) },
  ];

  // answers: { Q1: originalOptionIndex, I01: rating 1..5, L01: rating 1..5 }. Unknown ids and bad values are ignored.
  // Matching: M_d = A_d×0.6 + I_d×0.3 + R×0.1; missing parts are left out and the rest re-weighted.
  // mix lets staff compare other weightings against enrolment outcomes without changing live scoring.
  const MIX = [0.6, 0.3, 0.1];
  function blend(apt, int, readiness, mix = MIX) {
    return Object.fromEntries(DISCIPLINES.map((d) => [d.id,
      wavg([[wavg(DIMS.map((x) => [apt[x.id], d.w[x.id]])), mix[0]], [int[d.id], mix[1]], [readiness, mix[2]]]) || 0]));
  }

  // A puzzle answered faster than this was probably not read properly (shown on the passport and to staff).
  const RUSH_MS = 3000;

  // times (optional) = { questionId: milliseconds from showing the question to answering it }.
  function score(answers, times = {}) {
    const clean = {};
    for (const [id, v] of Object.entries(answers || {})) {
      const item = BY_ID[id];
      if (!item || !Number.isInteger(v)) continue;
      if (item.options ? v >= 0 && v < item.options.length : v >= 1 && v <= 5) clean[id] = v;
    }

    // Step 1: aptitude per dimension, difficulty-weighted percent correct.
    const apt = {}, aptCount = {};
    for (const d of DIMS) {
      const items = QUESTIONS.filter((x) => x.dim === d.id && x.id in clean);
      aptCount[d.id] = items.length;
      const total = items.reduce((t, x) => t + x.level, 0);
      apt[d.id] = total ? (items.reduce((t, x) => t + creditOf(x, clean[x.id]) * x.level, 0) / total) * 100 : null;
    }
    // Step 2: interest per discipline = sum of ratings / (5 × items) × 100, blended with the share of its pairs it won.
    const rate = (ids) => { const v = ids.filter((id) => id in clean).map((id) => clean[id]); return v.length ? (v.reduce((a, b) => a + b, 0) / (5 * v.length)) * 100 : null; };
    const won = (did) => { const shown = PAIRS.filter((p) => p.id in clean && p.d.includes(did)); return shown.length ? (shown.filter((p) => p.d[clean[p.id]] === did).length / shown.length) * 100 : null; };
    const int = Object.fromEntries(DISCIPLINES.map((d) => [d.id, wavg([[rate(d.interest), 1 - PAIR_WEIGHT], [won(d.id), PAIR_WEIGHT]])]));
    // Step 3: readiness.
    const readiness = rate(READINESS.map((x) => x.id));
    // Step 4: overall profile = A×0.5 + I×0.3 + R×0.2 (A weighted by the spec's marks per dimension).
    const A = wavg(DIMS.map((d) => [apt[d.id], d.marks]));
    const I = rate(INTEREST.map((x) => x.id));
    const overall = wavg([[A, 0.5], [I, 0.3], [readiness, 0.2]]);

    const M = blend(apt, int, readiness);
    const matches = DISCIPLINES.map((d) => {
      const Ad = wavg(DIMS.map((x) => [apt[x.id], d.w[x.id]]));
      const Id = int[d.id];
      const strengths = DIMS.filter((x) => apt[x.id] != null).sort((a, b) => d.w[b.id] * apt[b.id] - d.w[a.id] * apt[a.id]).slice(0, 2).map((x) => x.id);
      const quadrant = `${Ad >= 65 ? 'strong' : 'developing'}-${Id != null && Id >= 65 ? 'strong' : 'developing'}`;
      return { id: d.id, name: d.name, short: d.short, icon: d.icon, about: d.about, score: r1(M[d.id]), aptitude: r1(Ad), interest: r1(Id),
        band: band(M[d.id]), quadrant, quadrantText: QUADRANT[quadrant], strengths };
    }).sort((a, b) => b.score - a.score);

    const ctx = { apt, int };
    const ranked = PROFILES.map((p) => ({ name: p.name, meaning: p.meaning, action: p.action, score: p.f(ctx) }))
      .filter((p) => p.score != null).sort((a, b) => b.score - a.score);
    // A student can hold more than one profile: the top one, plus any other scoring 75 or more.
    const profiles = ranked.filter((p, i) => i === 0 || p.score >= 75).slice(0, 3).map((p) => ({ ...p, score: r1(p.score) }));

    const weakest = DIMS.filter((d) => apt[d.id] != null).sort((a, b) => apt[a.id] - apt[b.id]).slice(0, 2);
    const suggestions = [...weakest.map((d) => SUGGEST[d.id]), `Visit the ${matches[0].short} booth and try a hands-on taster activity.`];

    return {
      version: VERSION,
      answered: Object.keys(clean).length,
      aptitude: Object.fromEntries(DIMS.map((d) => [d.id, r1(apt[d.id])])),
      aptCount, // questions answered per skill: how much each aptitude score rests on
      rushed: Object.keys(clean).filter((id) => BY_ID[id].kind === 'cognitive' && Number.isFinite(times[id]) && times[id] < RUSH_MS).length,
      interest: Object.fromEntries(Object.entries(int).map(([k, v]) => [k, r1(v)])),
      readiness: r1(readiness),
      aptitudeTotal: r1(A),
      interestTotal: r1(I),
      overall: r1(overall),
      matches,
      top3: matches.slice(0, 3),
      profiles,
      suggestions,
      weakDims: weakest.map((d) => d.id), // lets the report translate suggestions
      correct: Object.fromEntries(QUESTIONS.filter((x) => x.id in clean).map((x) => [x.id, creditOf(x, clean[x.id])])),
      clean,
    };
  }

  // Entry eligibility from expected SPM grades (used by the boarding-pass look; grades are never sent to the server).
  // shortcut: placeholder rules, not the college's real entry requirements; replace with the admissions office's rules before Open Day.
  const GRADES = ['A+', 'A', 'A-', 'B+', 'B', 'C+', 'C', 'D', 'E', 'G']; // C or better = credit, E or better = pass
  const CORE = ['bm', 'eng', 'math', 'sci'];
  const ENTRY = {
    base: { credits: 3, pass: ['bm'], credit: [] },
    D1: { credit: ['math'] }, D2: { credit: ['math'], pass: ['bm', 'sci'] }, D3: { credit: ['math'], pass: ['bm', 'sci'] },
    D4: { pass: ['bm', 'eng'] }, D5: { pass: ['bm', 'eng'] }, D6: { credit: ['math'] },
    D7: { credit: ['math'], pass: ['bm', 'sci'] }, D8: { credit: ['math'], pass: ['bm', 'sci'] },
  };
  // g = { bm, eng, math, sci: grade, other: number of other subjects with a credit }.
  // Returns null until all four core grades are given, else { ok, missing: [{ kind: 'credits'|'credit'|'pass', n?, s? }] }.
  function eligible(id, g = {}) {
    if (CORE.some((s) => !GRADES.includes(g[s]))) return null;
    const rule = { ...ENTRY.base, ...ENTRY[id] }, lv = (s) => GRADES.indexOf(g[s]);
    const credits = CORE.filter((s) => lv(s) <= 6).length + Math.max(0, Number(g.other) || 0);
    const missing = [];
    if (credits < rule.credits) missing.push({ kind: 'credits', n: rule.credits });
    rule.credit.filter((s) => lv(s) > 6).forEach((s) => missing.push({ kind: 'credit', s }));
    rule.pass.filter((s) => lv(s) > 8).forEach((s) => missing.push({ kind: 'pass', s }));
    return { ok: !missing.length, missing };
  }

  // Programme facts shown on the blueprint drawings. null shows "to be confirmed".
  // shortcut: empty until admissions supplies real durations and fees; fill in years (number) and fee (RM per programme).
  const PROGRAMME = { D1: {}, D2: {}, D3: {}, D4: {}, D5: {}, D6: {}, D7: {}, D8: {} };

  const api = { VERSION, GRADES, CORE, ENTRY, eligible, PROGRAMME, RUSH_MS, PERMS, DIMS, DISCIPLINES, QUESTIONS, INTEREST, PAIRS, PAIR_WEIGHT, MIX, blend, READINESS, ALL, BY_ID, STAGES, SCALE, SCALE_AGREE, QUICK, pick, score, band };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MDC = api;
})(typeof window !== 'undefined' ? window : globalThis);
