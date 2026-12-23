// Annual totals, changes, model summaries and histogram counts. No individual records.
const studyData = {
  "changes": {
    "Shopping": -6908.355500000005,
    "Accommodation": 4622.0579
  },
  "annual": [
    [
      2023,
      180510.31100000002
    ],
    [
      2024,
      184077.46790000002
    ],
    [
      2025,
      181768.7229
    ]
  ],
  "risks": [
    {
      "cv": 0.1,
      "budget_jpy": 200000.0,
      "expected_jpy": 181768.7229,
      "simulated_risk": 0.0763,
      "theoretical_risk": 0.0773825549680654,
      "ci_low": 0.0711706901001805,
      "ci_high": 0.0816776487775421,
      "simulation_q95_jpy": 203218.0,
      "theoretical_q95_jpy": 203189.0,
      "reserve_jpy": 21420.2771,
      "error": 0.00108255496806535,
      "n": 10000.0,
      "seed": 42.0
    },
    {
      "cv": 0.2,
      "budget_jpy": 200000.0,
      "expected_jpy": 181768.7229,
      "simulated_risk": 0.2114,
      "theoretical_risk": 0.214589859761034,
      "ci_low": 0.203432370886307,
      "ci_high": 0.21953604485375,
      "simulation_q95_jpy": 226322.0,
      "theoretical_q95_jpy": 226256.0,
      "reserve_jpy": 44487.2771,
      "error": 0.00318985976103359,
      "n": 10000.0,
      "seed": 42.0
    },
    {
      "cv": 0.3,
      "budget_jpy": 200000.0,
      "expected_jpy": 181768.7229,
      "simulated_risk": 0.2657,
      "theoretical_risk": 0.269828521022452,
      "ci_low": 0.257061962706272,
      "ci_high": 0.274474681205022,
      "simulation_q95_jpy": 250487.0,
      "theoretical_q95_jpy": 250375.0,
      "reserve_jpy": 68606.2771,
      "error": 0.0041285210224517,
      "n": 10000.0,
      "seed": 42.0
    }
  ],
  "paired": [
    {
      "cv": 0.1,
      "n": 10000.0,
      "seed": 1152.0,
      "original_risk": 0.0795,
      "proportional_risk": 0.0529,
      "personalized_risk": 0.0529,
      "risk_reduction": 0.0266,
      "paired_mcse": 0.00160919326070396,
      "theoretical_adjusted_risk": 0.0499919338877838,
      "proportional_loss": 0.00625140076333666,
      "personalized_loss": 0.00185968994368216
    },
    {
      "cv": 0.2,
      "n": 10000.0,
      "seed": 1153.0,
      "original_risk": 0.2134,
      "proportional_risk": 0.0474,
      "personalized_risk": 0.0474,
      "risk_reduction": 0.166,
      "paired_mcse": 0.0037209924184897,
      "theoretical_adjusted_risk": 0.0499999520843087,
      "proportional_loss": 0.315746837199921,
      "personalized_loss": 0.093931410883111
    },
    {
      "cv": 0.3,
      "n": 10000.0,
      "seed": 1154.0,
      "original_risk": 0.274,
      "proportional_risk": 0.0488,
      "personalized_risk": 0.0488,
      "risk_reduction": 0.2252,
      "paired_mcse": 0.00417734856387427,
      "theoretical_adjusted_risk": 0.0499990131392099,
      "proportional_loss": 0.791669860092611,
      "personalized_loss": 0.26468639422029
    }
  ],
  "width": 10000,
  "hist": [
    [
      120000,
      1
    ],
    [
      130000,
      44
    ],
    [
      140000,
      209
    ],
    [
      150000,
      603
    ],
    [
      160000,
      1134
    ],
    [
      170000,
      1459
    ],
    [
      180000,
      1679
    ],
    [
      190000,
      1571
    ],
    [
      200000,
      1186
    ],
    [
      210000,
      829
    ],
    [
      220000,
      566
    ],
    [
      230000,
      322
    ],
    [
      240000,
      195
    ],
    [
      250000,
      97
    ],
    [
      260000,
      55
    ],
    [
      270000,
      27
    ],
    [
      280000,
      9
    ],
    [
      290000,
      6
    ],
    [
      300000,
      5
    ],
    [
      310000,
      2
    ],
    [
      320000,
      0
    ],
    [
      330000,
      0
    ],
    [
      340000,
      0
    ],
    [
      350000,
      1
    ]
  ]
};
if (typeof module !== 'undefined') module.exports = studyData;
