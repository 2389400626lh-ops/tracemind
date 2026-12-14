/**
 * TraceMind 跨学科高频认知误区题库
 * 每道题均包含：前置知识图谱、真实高频错误样本、步级错因检测规则、三级苏格拉底脚手架与同构迁移微测试。
 */

export const PROBLEMS = [
  {
    id: 'calc-chain-rule',
    subject: 'Calculus',
    difficulty: 'Introductory',
    title: 'Derivative of a Composite Exponential',
    prompt: 'Find the derivative of f(x) = e^(3x² + 1) with respect to x, showing each reasoning step.',
    learningObjective: 'Decompose composite functions into outer/inner layers and multiply by the inner derivative.',
    conceptGraph: {
      nodes: [
        { id: 'exp-base', label: 'd/du (e^u) = e^u', x: 110, y: 70 },
        { id: 'power-rule', label: 'Power Rule', x: 110, y: 190 },
        { id: 'composite-id', label: 'Outer / Inner Split', x: 310, y: 130 },
        { id: 'chain-rule', label: 'Chain Rule Product', x: 520, y: 130 }
      ],
      edges: [
        ['exp-base', 'composite-id'],
        ['power-rule', 'composite-id'],
        ['composite-id', 'chain-rule']
      ]
    },
    flawedSample: [
      'Identify f(x) = e^(3x² + 1) as an exponential function with exponent u = 3x² + 1.',
      'Since the derivative of e^x is e^x, the derivative of e^(3x² + 1) is simply e^(3x² + 1).',
      'Therefore f\'(x) = e^(3x² + 1).'
    ],
    masterySample: [
      'Decompose f(x) into outer function g(u) = e^u and inner function u(x) = 3x² + 1.',
      'Differentiate outer with respect to u: g\'(u) = e^u = e^(3x² + 1).',
      'Differentiate inner with respect to x: u\'(x) = 6x.',
      'Apply the chain rule f\'(x) = g\'(u) * u\'(x) = 6x * e^(3x² + 1).'
    ],
    misconceptions: [
      {
        id: 'missing-inner-derivative',
        title: 'Chain Rule Inner-Derivative Omission',
        rootNodeId: 'chain-rule',
        impactedNodeIds: ['chain-rule'],
        pattern: /simply\s*e\^|is\s*e\^\(3x|still\s*e\^|unchanged|same\s*as\s*e\^/i,
        negativePattern: /6x|u'\(x\)|inner\s*derivative|chain\s*rule/i,
        summary: 'Treated e^(u(x)) as if u(x) were the independent variable x, dropping the factor du/dx.',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'When x changes by a tiny Δx, does the exponent (3x² + 1) change by the same amount Δx, or faster?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'Test your rule on h(x) = e^(2x) at x = 0: the slope of e^(2x) is twice as steep as e^x, yet e^(2·0) = 1. What factor is missing?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Rewrite your step by writing u = 3x² + 1, computing du/dx separately, and multiplying g\'(u) by du/dx.'
          }
        ]
      },
      {
        id: 'power-rule-on-exp',
        title: 'Power Rule Misapplied to Exponential',
        rootNodeId: 'exp-base',
        impactedNodeIds: ['composite-id', 'chain-rule'],
        pattern: /\(3x.*\)\s*\*?\s*e\^\(3x.*-\s*1|bring\s*down\s*the\s*exponent/i,
        negativePattern: /6x\s*\*?\s*e\^\(3x/i,
        summary: 'Applied the polynomial power rule d/dx(x^n) = n·x^(n-1) to a constant-base exponential e^u.',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'In x^n, the variable is in the base. In e^(3x²+1), where is the variable located?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'If d/dx(e^x) were x·e^(x-1), then at x = 0 the slope of e^x would be 0. Does the graph of e^x look flat at x = 0?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Keep the exponential factor e^(3x²+1) intact as the outer derivative, then multiply by the derivative of 3x² + 1.'
          }
        ]
      }
    ],
    masteryMatchers: [/6x/i, /e\^\(3x/i],
    transferCheck: {
      question: 'Transfer Check: Without expanding, what is the derivative of g(x) = sin(4x³)?',
      options: [
        {
          id: 'a',
          text: 'cos(4x³)',
          correct: false,
          feedback: 'This repeats the exact same inner-derivative omission: you differentiated sin(u) to cos(u) but forgot du/dx.'
        },
        {
          id: 'b',
          text: '12x² · cos(4x³)',
          correct: true,
          feedback: 'Verified Mastery! You multiplied the outer derivative cos(4x³) by the inner derivative d/dx(4x³) = 12x².'
        },
        {
          id: 'c',
          text: 'cos(12x²)',
          correct: false,
          feedback: 'Watch out: the inner function 4x³ stays inside cos(·); its derivative 12x² multiplies outside.'
        }
      ]
    }
  },
  {
    id: 'cs-binary-search',
    subject: 'Computer Science',
    difficulty: 'Intermediate',
    title: 'Binary Search Loop Invariant & Termination',
    prompt: 'You are searching a sorted array A[0..n-1] for target T using inclusive bounds low = 0, high = n - 1. Trace the loop condition and pointer updates so it never infinite-loops or misses T.',
    learningObjective: 'Maintain a consistent search-interval invariant ([low, high]) and guarantee strict interval shrinkage.',
    conceptGraph: {
      nodes: [
        { id: 'sorted-pre', label: 'Monotonic Order', x: 110, y: 70 },
        { id: 'interval-inv', label: 'Closed Interval [lo, hi]', x: 110, y: 190 },
        { id: 'mid-update', label: 'Strict Shrink (mid±1)', x: 320, y: 130 },
        { id: 'termination', label: 'Loop Termination', x: 525, y: 130 }
      ],
      edges: [
        ['sorted-pre', 'mid-update'],
        ['interval-inv', 'mid-update'],
        ['mid-update', 'termination']
      ]
    },
    flawedSample: [
      'Initialize low = 0 and high = n - 1 to represent the closed interval [low, high].',
      'Loop while low < high, compute mid = Math.floor((low + high) / 2).',
      'If A[mid] < T, set low = mid; if A[mid] > T, set high = mid.'
    ],
    masterySample: [
      'Maintain the invariant that if T exists, it lies in the closed interval [low, high] starting at [0, n - 1].',
      'Loop while low <= high so the single-element interval low == high is still checked.',
      'Compute mid = low + Math.floor((high - low) / 2). If A[mid] == T return mid.',
      'If A[mid] < T set low = mid + 1; else set high = mid - 1, strictly shrinking the interval every iteration.'
    ],
    misconceptions: [
      {
        id: 'non-shrinking-pointer',
        title: 'Non-Shrinking Pointer Update (Infinite Loop)',
        rootNodeId: 'mid-update',
        impactedNodeIds: ['termination'],
        pattern: /low\s*=\s*mid(?!\s*\+\s*1)|high\s*=\s*mid(?!\s*-\s*1)/i,
        negativePattern: /mid\s*\+\s*1.*mid\s*-\s*1|mid\s*-\s*1.*mid\s*\+\s*1/i,
        summary: 'Assigned low = mid or high = mid on a closed interval after already checking A[mid], allowing the interval size to stall.',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'Once you know A[mid] != T, does index mid still belong inside your candidate interval?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'Trace A = [2, 8], T = 8 with low = 0, high = 1. What is mid = floor((0+1)/2), and what happens to low = mid on the next iteration?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Exclude mid on both branches: update low = mid + 1 when A[mid] < T, and high = mid - 1 when A[mid] > T.'
          }
        ]
      },
      {
        id: 'off-by-one-condition',
        title: 'Off-by-One Termination Condition (low < high)',
        rootNodeId: 'interval-inv',
        impactedNodeIds: ['mid-update', 'termination'],
        pattern: /while\s*\(?\s*low\s*<\s*high\b/i,
        negativePattern: /low\s*<=\s*high/i,
        summary: 'Used strict inequality low < high with a closed interval [low, high], skipping the final candidate when low == high.',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'When low == high in a closed interval [low, high], how many unchecked elements remain?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'Run your loop on a 1-element array A = [42] with T = 42. Initially low = 0 and high = 0. Does the loop body ever execute?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Change the loop guard to while (low <= high) so the 1-element interval is inspected before returning not-found.'
          }
        ]
      }
    ],
    masteryMatchers: [/low\s*<=\s*high/i, /mid\s*\+\s*1/i, /mid\s*-\s*1/i],
    transferCheck: {
      question: 'Transfer Check: If you instead use a HALF-OPEN interval [low, high) with high = n, which pair preserves both termination and completeness?',
      options: [
        {
          id: 'a',
          text: 'while (low < high), with low = mid + 1 and high = mid',
          correct: true,
          feedback: 'Verified Mastery! In [low, high), low == high means empty, mid is excluded from the right via high = mid, and excluded from the left via low = mid + 1.'
        },
        {
          id: 'b',
          text: 'while (low <= high), with low = mid and high = mid - 1',
          correct: false,
          feedback: 'That mixes closed-interval termination with a stalling low = mid update and can index out of bounds at high = n.'
        },
        {
          id: 'c',
          text: 'while (low < high), with low = mid and high = mid',
          correct: false,
          feedback: 'When high - low == 1, mid == low, so low = mid never shrinks the interval.'
        }
      ]
    }
  },
  {
    id: 'prob-bayes-inversion',
    subject: 'Probability',
    difficulty: 'Intermediate',
    title: 'Medical Test & Base-Rate Neglect',
    prompt: 'A rare condition affects 1% of a population. A test has 95% sensitivity (true positive) and 95% specificity (true negative). If a random person tests positive, reason through P(Disease | Positive).',
    learningObjective: 'Distinguish P(Positive | Disease) from P(Disease | Positive) and weight by prior prevalence.',
    conceptGraph: {
      nodes: [
        { id: 'base-rate', label: 'Prior Base Rate P(D)', x: 110, y: 70 },
        { id: 'cond-dir', label: 'Conditional Direction', x: 110, y: 190 },
        { id: 'false-pos', label: 'False Positive Mass', x: 315, y: 130 },
        { id: 'bayes-post', label: 'Posterior P(D | +)', x: 525, y: 130 }
      ],
      edges: [
        ['base-rate', 'false-pos'],
        ['cond-dir', 'false-pos'],
        ['false-pos', 'bayes-post']
      ]
    },
    flawedSample: [
      'The test is 95% accurate for both sick and healthy people.',
      'Since the person tested positive and the test has 95% sensitivity, there is a 95% chance they have the disease.',
      'Therefore P(Disease | Positive) = 0.95.'
    ],
    masterySample: [
      'Imagine a cohort of 10,000 people: 1% (100 people) have the disease and 9,900 do not.',
      'True positives: 95% of 100 = 95 people. False positives: 5% of 9,900 = 495 people.',
      'Total positive tests = 95 + 495 = 590.',
      'By Bayes theorem, P(Disease | Positive) = 95 / 590 ≈ 16.1%.'
    ],
    misconceptions: [
      {
        id: 'prosecutor-fallacy',
        title: 'Conditional Probability Inversion (Base-Rate Neglect)',
        rootNodeId: 'cond-dir',
        impactedNodeIds: ['false-pos', 'bayes-post'],
        pattern: /95%\s*chance|p\(disease\s*\|\s*positive\)\s*=\s*0?\.?95|therefore.*95%/i,
        negativePattern: /495|590|16\.?1|0\.16|false\s*positive/i,
        summary: 'Equated P(Positive | Disease) = 95% with the inverse probability P(Disease | Positive), ignoring the 99% healthy base rate.',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'In a group of 10,000 people, how many are healthy? How many of those healthy people will trigger a 5% false positive?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'Suppose a disease affects 0 people out of 10,000, and the test still has a 5% false-positive rate. If someone tests positive, is their chance of disease 95% or 0%?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Compute True Positives (0.01 × 0.95) and False Positives (0.99 × 0.05), then divide True Positives by the sum of ALL positives.'
          }
        ]
      }
    ],
    masteryMatchers: [/16\.?1|0\.16|95\s*\/\s*590/i, /false\s*positive|495|0\.99\s*\*?\s*0\.05/i],
    transferCheck: {
      question: 'Transfer Check: A spam filter catches 99% of spam and flags 2% of legitimate emails. If only 10% of incoming mail is spam, what drives the precision of a "Spam" flag?',
      options: [
        {
          id: 'a',
          text: 'It is automatically 99% because the filter catches 99% of spam.',
          correct: false,
          feedback: 'That confuses sensitivity P(Flag | Spam) with precision P(Spam | Flag).'
        },
        {
          id: 'b',
          text: 'Comparing true spam flags (0.10 × 0.99 = 9.9%) against legitimate false flags (0.90 × 0.02 = 1.8%), giving ~84.6%.',
          correct: true,
          feedback: 'Verified Mastery! You weighted both true positives and false positives by the 10% vs 90% base rates.'
        },
        {
          id: 'c',
          text: 'Subtracting 2% from 99% to get 97%.',
          correct: false,
          feedback: 'Sensitivity and false-positive rate operate on two different subpopulations (spam vs legitimate) and cannot be directly subtracted.'
        }
      ]
    }
  },
  {
    id: 'phys-inclined-plane',
    subject: 'Physics',
    difficulty: 'Introductory',
    title: 'Normal Force on a Frictionless Incline',
    prompt: 'A block of mass m slides down a frictionless ramp inclined at angle θ above the horizontal. Determine the normal force N exerted by the ramp on the block.',
    learningObjective: 'Project gravity onto rotated axes parallel and perpendicular to the contact surface.',
    conceptGraph: {
      nodes: [
        { id: 'fbd-forces', label: 'Free-Body Forces', x: 110, y: 70 },
        { id: 'rot-axes', label: 'Rotated Axes (∥, ⊥)', x: 110, y: 190 },
        { id: 'trig-proj', label: 'Gravity Projection', x: 315, y: 130 },
        { id: 'normal-eq', label: 'N = mg cos(θ)', x: 525, y: 130 }
      ],
      edges: [
        ['fbd-forces', 'trig-proj'],
        ['rot-axes', 'trig-proj'],
        ['trig-proj', 'normal-eq']
      ]
    },
    flawedSample: [
      'Gravity pulls the block straight down with force mg.',
      'By Newton\'s third law, the ramp pushes back with an equal and opposite normal force N = mg.',
      'So the normal force is mg regardless of the angle θ.'
    ],
    masterySample: [
      'Choose axes parallel and perpendicular to the ramp surface.',
      'Resolve gravity mg into mg·sin(θ) parallel to the ramp and mg·cos(θ) perpendicular into the ramp.',
      'Since there is no acceleration perpendicular to the ramp (a_⊥ = 0), N - mg·cos(θ) = 0.',
      'Therefore N = mg·cos(θ).'
    ],
    misconceptions: [
      {
        id: 'normal-equals-weight',
        title: 'Normal Force Equated to Full Weight (N = mg)',
        rootNodeId: 'rot-axes',
        impactedNodeIds: ['trig-proj', 'normal-eq'],
        pattern: /n\s*=\s*mg(?!\s*\*?\s*cos)|equal\s*and\s*opposite.*mg|regardless\s*of.*angle/i,
        negativePattern: /cos\s*\(?θ|cos\s*\(?theta/i,
        summary: 'Assumed N = mg holds on tilted surfaces and misattributed normal force to a Newton\'s 3rd-law pair with gravity.',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'Which direction does the normal force point—straight up vertically, or perpendicular to the ramp surface?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'Tilt the ramp all the way to θ = 90° (a vertical wall). If you drop the block next to the wall, does the wall push sideways with force mg, or 0?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Balance forces along the axis perpendicular to the ramp: set N equal to the perpendicular component of gravity, mg·cos(θ).'
          }
        ]
      },
      {
        id: 'sin-cos-swap',
        title: 'Sin/Cos Component Swap on Incline',
        rootNodeId: 'trig-proj',
        impactedNodeIds: ['normal-eq'],
        pattern: /n\s*=\s*mg\s*\*?\s*sin/i,
        negativePattern: /n\s*=\s*mg\s*\*?\s*cos/i,
        summary: 'Swapped sin(θ) and cos(θ) when decomposing gravity into perpendicular vs parallel components.',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'Test the limiting case θ = 0° (a flat floor): what must N equal when the ramp is flat?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'At θ = 0°, sin(0°) = 0 while cos(0°) = 1. Which trig function recovers N = mg on a flat floor?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Assign mg·cos(θ) to the perpendicular (normal) axis and mg·sin(θ) to the downhill acceleration axis.'
          }
        ]
      }
    ],
    masteryMatchers: [/mg\s*[*·]?\s*cos/i, /perpendicular|a_⊥|rotated/i],
    transferCheck: {
      question: 'Transfer Check: On the same frictionless ramp at angle θ, what is the downhill acceleration a_∥ of the block?',
      options: [
        {
          id: 'a',
          text: 'g · cos(θ)',
          correct: false,
          feedback: 'Check θ = 0° (flat floor): g·cos(0°) = g would mean a block accelerates sideways on a flat table!'
        },
        {
          id: 'b',
          text: 'g · sin(θ)',
          correct: true,
          feedback: 'Verified Mastery! At θ = 0°, a_∥ = 0; at θ = 90° (free fall), a_∥ = g.'
        },
        {
          id: 'c',
          text: 'g · tan(θ)',
          correct: false,
          feedback: 'At θ → 90°, tan(θ) → ∞, which is physically impossible for gravity alone.'
        }
      ]
    }
  },
  {
    id: 'linalg-matrix-commute',
    subject: 'Linear Algebra',
    difficulty: 'Intermediate',
    title: 'Expanding (A + B)² for Square Matrices',
    prompt: 'Given two n×n matrices A and B, expand (A + B)² and explain whether it equals A² + 2AB + B².',
    learningObjective: 'Preserve operand order in matrix multiplication and recognize non-commutativity (AB ≠ BA).',
    conceptGraph: {
      nodes: [
        { id: 'dist-law', label: 'Distributive Law', x: 110, y: 70 },
        { id: 'non-comm', label: 'Non-Commutativity', x: 110, y: 190 },
        { id: 'order-pres', label: 'Order Preservation', x: 315, y: 130 },
        { id: 'matrix-exp', label: 'A² + AB + BA + B²', x: 525, y: 130 }
      ],
      edges: [
        ['dist-law', 'order-pres'],
        ['non-comm', 'order-pres'],
        ['order-pres', 'matrix-exp']
      ]
    },
    flawedSample: [
      'Write (A + B)² as (A + B)(A + B).',
      'Distribute terms to get A² + AB + BA + B².',
      'Combine the middle terms AB + BA into 2AB, so (A + B)² = A² + 2AB + B².'
    ],
    masterySample: [
      'Write (A + B)² = (A + B)(A + B).',
      'Distribute while preserving left-to-right order: A² + AB + BA + B².',
      'Because matrix multiplication is generally non-commutative (AB ≠ BA), AB and BA cannot be merged into 2AB unless A and B commute.'
    ],
    misconceptions: [
      {
        id: 'scalar-commutativity-transfer',
        title: 'Scalar Commutativity Over-Generalized to Matrices',
        rootNodeId: 'non-comm',
        impactedNodeIds: ['order-pres', 'matrix-exp'],
        pattern: /into\s*2ab|=\s*a²\s*\+\s*2ab\s*\+\s*b²|=\s*a\^2\s*\+\s*2ab/i,
        negativePattern: /cannot\s*be\s*merged|unless.*commute|ab\s*≠\s*ba|ab\s*!=\s*ba|non-commut/i,
        summary: 'Assumed AB = BA from real-number algebra and collapsed AB + BA into 2AB.',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'Think of matrices as 2D geometric transformations: does rotating 90° then reflecting across the x-axis produce the same result as reflecting first then rotating?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'Compute AB and BA for A = [[1, 0], [0, 0]] and B = [[0, 1], [0, 0]]. Are the two products equal?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Keep the four-term expansion A² + AB + BA + B² and state the exact condition (AB = BA) needed to simplify it to A² + 2AB + B².'
          }
        ]
      }
    ],
    masteryMatchers: [/a²\s*\+\s*ab\s*\+\s*ba\s*\+\s*b²|a\^2\s*\+\s*ab\s*\+\s*ba\s*\+\s*b\^2/i, /non-commut|ab\s*≠\s*ba|ab\s*!=\s*ba|commute/i],
    transferCheck: {
      question: 'Transfer Check: For invertible n×n matrices A and B, what is (AB)⁻¹?',
      options: [
        {
          id: 'a',
          text: 'A⁻¹ B⁻¹',
          correct: false,
          feedback: 'Test it: (AB)(A⁻¹B⁻¹) cannot cancel B with A⁻¹ in the middle unless they commute.'
        },
        {
          id: 'b',
          text: 'B⁻¹ A⁻¹',
          correct: true,
          feedback: 'Verified Mastery! Socks-and-shoes rule: (AB)(B⁻¹A⁻¹) = A(BB⁻¹)A⁻¹ = AA⁻¹ = I.'
        },
        {
          id: 'c',
          text: '1 / (AB)',
          correct: false,
          feedback: 'Matrix division is undefined; you must use inverse multiplication in reverse order.'
        }
      ]
    }
  },
  {
    id: 'algo-recursion-base',
    subject: 'Algorithms',
    difficulty: 'Introductory',
    title: 'Recursive Power Function & Base-Case Coverage',
    prompt: 'Design a recursive function power(x, n) for integer n ≥ 0 that runs in O(log n) time. Trace the recurrence and base case.',
    learningObjective: 'Cover all reachable base cases and avoid recomputing identical recursive subproblems.',
    conceptGraph: {
      nodes: [
        { id: 'base-case', label: 'Base Case n = 0', x: 110, y: 70 },
        { id: 'subproblem', label: 'Halving n / 2', x: 110, y: 190 },
        { id: 'memo-reuse', label: 'Store Half Result', x: 315, y: 130 },
        { id: 'log-time', label: 'O(log n) Complexity', x: 525, y: 130 }
      ],
      edges: [
        ['base-case', 'memo-reuse'],
        ['subproblem', 'memo-reuse'],
        ['memo-reuse', 'log-time']
      ]
    },
    flawedSample: [
      'Set base case: if n == 0 return 1.',
      'For even n, return power(x, n / 2) * power(x, n / 2).',
      'Since n is halved each step, the total runtime is O(log n).'
    ],
    masterySample: [
      'Base case: if n == 0 return 1.',
      'Compute half = power(x, Math.floor(n / 2)) ONCE and store it in a local variable.',
      'If n is even return half * half; if n is odd return half * half * x.',
      'Recurrence T(n) = T(n/2) + O(1), which solves to O(log n).'
    ],
    misconceptions: [
      {
        id: 'duplicate-recursive-call',
        title: 'Duplicate Subproblem Call Destroys O(log n)',
        rootNodeId: 'memo-reuse',
        impactedNodeIds: ['log-time'],
        pattern: /power\([^)]*\)\s*\*\s*power\(/i,
        negativePattern: /half\s*\*?\s*half|once|store/i,
        summary: 'Called power(x, n/2) twice per level, creating recurrence T(n) = 2T(n/2) + O(1) = O(n) instead of O(log n).',
        scaffolding: [
          {
            tier: 1,
            label: 'Conceptual Nudge',
            prompt: 'How many total recursive calls are spawned at depth k when every node makes TWO calls of size n/2?'
          },
          {
            tier: 2,
            label: 'Counterexample Stress-Test',
            prompt: 'Draw the call tree for n = 8: 1 call at top → 2 calls for n=4 → 4 calls for n=2 → 8 calls for n=1. How does 1+2+4+8 compare to log₂(8) = 3?'
          },
          {
            tier: 3,
            label: 'Guided Repair',
            prompt: 'Assign const half = power(x, Math.floor(n / 2)) once, then return half * half (multiplying by x if n is odd).'
          }
        ]
      }
    ],
    masteryMatchers: [/half\s*=\s*power/i, /half\s*\*\s*half/i],
    transferCheck: {
      question: 'Transfer Check: What is the time complexity of T(n) = 2T(n/2) + O(1) versus T(n) = T(n/2) + O(1)?',
      options: [
        {
          id: 'a',
          text: 'Both are O(log n) because the input is divided by 2.',
          correct: false,
          feedback: 'The branching factor matters: 2 branches of depth log₂(n) create 2^(log₂ n) = n leaves.'
        },
        {
          id: 'b',
          text: 'O(n) for 2T(n/2) + O(1), and O(log n) for T(n/2) + O(1).',
          correct: true,
          feedback: 'Verified Mastery! Eliminating duplicate calls collapses the recursion tree into a single chain of length log₂(n).'
        },
        {
          id: 'c',
          text: 'O(n log n) and O(n).',
          correct: false,
          feedback: 'O(n log n) arises when each level does O(n) work (like Merge Sort), not O(1).'
        }
      ]
    }
  }
];

export const COHORT_BASELINE = [
  {
    misconception: 'Chain Rule Inner-Derivative Omission',
    subject: 'Calculus',
    studentsAffected: 41,
    cohortSize: 64,
    avgHintsBeforeMastery: 1.8,
    transferPassRate: 88
  },
  {
    misconception: 'Conditional Probability Inversion',
    subject: 'Probability',
    studentsAffected: 47,
    cohortSize: 64,
    avgHintsBeforeMastery: 2.1,
    transferPassRate: 84
  },
  {
    misconception: 'Non-Shrinking Binary Search Bounds',
    subject: 'Computer Science',
    studentsAffected: 35,
    cohortSize: 64,
    avgHintsBeforeMastery: 1.6,
    transferPassRate: 91
  },
  {
    misconception: 'Normal Force Equated to Full Weight',
    subject: 'Physics',
    studentsAffected: 38,
    cohortSize: 64,
    avgHintsBeforeMastery: 1.7,
    transferPassRate: 86
  },
  {
    misconception: 'Scalar Commutativity in Matrices',
    subject: 'Linear Algebra',
    studentsAffected: 29,
    cohortSize: 64,
    avgHintsBeforeMastery: 1.4,
    transferPassRate: 93
  }
];
