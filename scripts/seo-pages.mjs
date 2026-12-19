export const SEO_SITE_URL = 'https://lab.hashee.space';
export const SEO_PAGES = [
  {
    "slug": "chemical-equation-balancer",
    "title": "Chemical Equation Balancer | Hashee Lab",
    "description": "Learn how to balance chemical equations with atom conservation, coefficients, and a clear step-by-step workflow in Hashee Lab.",
    "h1": "Chemical Equation Balancer",
    "intro": "A balanced chemical equation represents the same number of atoms of every element on both sides of a reaction. This page explains the conservation principles behind balancing and links to the Hashee Lab reaction workspace.",
    "sections": [
      [
        "What balancing means",
        "Balancing changes stoichiometric coefficients, not chemical subscripts. The coefficients scale whole formula units so that each element has equal atom totals among reactants and products. This expresses conservation of matter in an ordinary chemical reaction."
      ],
      [
        "A practical balancing workflow",
        "Write correct reactant and product formulas first. Count atoms on each side, then adjust coefficients to equalize elements while keeping the smallest whole-number ratio. Recount every element and, for ionic equations, check net charge as well as atoms."
      ],
      [
        "Common sources of error",
        "Changing a subscript changes the identity of a chemical species and is not a valid balancing step. Polyatomic ions may be treated as units only when they remain unchanged on both sides. Redox reactions may require separate attention to electron and charge balance."
      ]
    ],
    "steps": [
      "Confirm the chemical formulas and physical context.",
      "Count each element on the reactant and product sides.",
      "Adjust coefficients without changing formula subscripts.",
      "Reduce coefficients to the smallest whole-number ratio and verify atoms and charge."
    ],
    "faq": [
      [
        "Can I change subscripts to balance an equation?",
        "No. Subscripts define a compound's composition. Balancing uses coefficients placed before formulas."
      ],
      [
        "Does atom balance guarantee a chemically feasible reaction?",
        "No. A balanced equation satisfies conservation constraints; it does not establish that a reaction occurs or proceeds under a particular condition."
      ]
    ],
    "tool": "/reactions",
    "cta": "Open the reaction workspace"
  },
  {
    "slug": "molecular-weight-calculator",
    "title": "Molecular Weight Calculator | Hashee Lab",
    "description": "Understand molecular weight and molar mass calculations from chemical formulas, atomic weights, and formula-unit composition.",
    "h1": "Molecular Weight Calculator",
    "intro": "Molecular weight is calculated from the elemental composition of a molecular formula. Hashee Lab's formula workspace helps inspect formula composition and molar-mass calculations using atomic-weight data.",
    "sections": [
      [
        "How molar mass is calculated",
        "For a formula, multiply each element's atomic weight by the number of atoms represented by its subscript, then sum the contributions. The result is commonly reported in grams per mole (g·mol⁻¹). For ionic solids, formula mass is the more precise term because the substance is represented by formula units rather than discrete molecules."
      ],
      [
        "Reading a formula correctly",
        "Parentheses multiply every atom inside the group. Hydrate notation adds the atoms contributed by the water component and its coefficient. Charges do not change the elemental atom count, although the chemical species and electron accounting may matter in other calculations."
      ],
      [
        "Precision and assumptions",
        "Calculated values depend on the atomic-weight values and rounding convention used. Naturally occurring elements can have standard atomic-weight intervals or isotope-dependent masses; a single tabulated value is an approximation for many samples."
      ]
    ],
    "steps": [
      "Enter a valid chemical formula with correct element symbols.",
      "Expand parentheses and hydrate components according to their multipliers.",
      "Multiply each element's atomic weight by its atom count.",
      "Sum contributions and report the unit and rounding convention."
    ],
    "faq": [
      [
        "Is molecular weight the same as molar mass?",
        "They are numerically related for a given molecular entity, but molecular weight is a relative dimensionless quantity while molar mass has units such as g·mol⁻¹."
      ],
      [
        "Why can published molar masses differ slightly?",
        "Sources may use different atomic-weight tables, isotope compositions, and rounding conventions."
      ]
    ],
    "tool": "/formula",
    "cta": "Open the formula calculator"
  },
  {
    "slug": "chemistry-calculator",
    "title": "Chemistry Calculator | Hashee Lab",
    "description": "Explore chemistry calculations involving formulas, quantities, concentrations, analytical measurements, and unit-aware results.",
    "h1": "Chemistry Calculator",
    "intro": "Chemistry calculations connect measured quantities to chemical models. This guide introduces the dimensional-analysis habits that make calculator results interpretable and reproducible.",
    "sections": [
      [
        "Start with the chemical quantity",
        "Identify whether the problem concerns amount of substance, mass, concentration, volume, pressure, energy, or a derived analytical quantity. Write the governing relationship and define each symbol before substituting values."
      ],
      [
        "Use dimensional analysis",
        "Convert inputs to compatible units before combining them. Track units through multiplication and division; a numerically plausible result can still be wrong if the units do not reduce to the intended quantity."
      ],
      [
        "Report assumptions with the result",
        "State significant figures, temperature or pressure conditions where relevant, and any ideal-solution or ideal-gas assumptions. A calculation is only as reliable as its input data and model."
      ]
    ],
    "steps": [
      "Identify the target quantity and required inputs.",
      "Choose a governing equation and check its assumptions.",
      "Convert inputs to consistent units and calculate.",
      "Check dimensions, significant figures, and physical plausibility."
    ],
    "faq": [
      [
        "Why should I include units in every input?",
        "Units expose incompatible quantities and help prevent conversion errors."
      ],
      [
        "Should I round intermediate values?",
        "Usually retain guard digits during intermediate steps and round the final result to a precision justified by the inputs and model."
      ]
    ],
    "tool": "/analytical-calculator",
    "cta": "Open the analytical calculator"
  },
  {
    "slug": "thermodynamics-calculator",
    "title": "Thermodynamics Calculator | Hashee Lab",
    "description": "Review thermodynamic state functions, heat, work, enthalpy, entropy, and Gibbs energy with explicit sign conventions and assumptions.",
    "h1": "Thermodynamics Calculator",
    "intro": "Thermodynamics relates heat, work, energy, and the direction of physical and chemical change. Reliable calculations require a clearly defined system, state variables, and sign convention.",
    "sections": [
      [
        "Choose the system and convention",
        "Define the system boundary and whether the process is treated as constant pressure, constant volume, or another specified path. State the sign convention for heat and work before using the first law."
      ],
      [
        "State functions and process quantities",
        "Internal energy, enthalpy, entropy, and Gibbs energy are state functions. Heat and work are path-dependent energy transfers. Do not treat a measured heat value as a state function without specifying the process."
      ],
      [
        "Gibbs energy and spontaneity",
        "At constant temperature and pressure, a negative Gibbs energy change indicates thermodynamic favorability for the specified process and state. It does not specify the reaction rate or guarantee a rapid observable change."
      ]
    ],
    "steps": [
      "Define the system, initial and final states, and process constraints.",
      "Select the thermodynamic relation appropriate to those constraints.",
      "Use consistent units and state the sign convention.",
      "Interpret the result separately from kinetic feasibility."
    ],
    "faq": [
      [
        "Does negative ΔG mean a reaction is fast?",
        "No. Gibbs energy addresses thermodynamic favorability, not the activation barrier or reaction rate."
      ],
      [
        "Are heat and enthalpy interchangeable?",
        "Not generally. Under constant-pressure conditions with only pressure–volume work, heat transferred equals the enthalpy change."
      ]
    ],
    "tool": "/thermodynamics",
    "cta": "Open the thermodynamics studio"
  },
  {
    "slug": "chemical-equilibrium-calculator",
    "title": "Chemical Equilibrium Calculator | Hashee Lab",
    "description": "Understand equilibrium constants, reaction quotients, concentration relationships, and how conditions influence chemical equilibrium.",
    "h1": "Chemical Equilibrium Calculator",
    "intro": "Chemical equilibrium is a dynamic state in which forward and reverse reaction rates are equal. The equilibrium composition is described by an equilibrium constant for a specified reaction and temperature.",
    "sections": [
      [
        "Equilibrium constant expressions",
        "For a reaction written with specified stoichiometric coefficients, the equilibrium expression uses activities. In dilute solution, concentrations are often used as approximations; for gases, partial pressures may be used under an appropriate convention. Pure solids and liquids are omitted from the conventional expression."
      ],
      [
        "Reaction quotient and direction",
        "The reaction quotient has the same mathematical form as the equilibrium expression but uses the current composition. Comparing Q with K indicates which direction is favored as the system approaches equilibrium under the stated conditions."
      ],
      [
        "Temperature and model limits",
        "The equilibrium constant depends on temperature. Changes in concentration or pressure can shift the equilibrium composition without changing K at fixed temperature. Non-ideal mixtures may require activities or fugacities rather than raw concentrations or pressures."
      ]
    ],
    "steps": [
      "Write the balanced reaction and specify the temperature.",
      "Construct the K expression from the reaction stoichiometry.",
      "Use initial conditions and an ICE table to express equilibrium quantities.",
      "Solve for physically admissible concentrations and verify the result."
    ],
    "faq": [
      [
        "Does a catalyst change the equilibrium constant?",
        "No. A catalyst changes the rates of forward and reverse processes, not the equilibrium constant."
      ],
      [
        "Can I use concentrations for every solution?",
        "Concentration-based expressions are approximations that work best under suitable dilute-solution conditions; rigorous thermodynamics uses activities."
      ]
    ],
    "tool": "/reactions",
    "cta": "Open the reaction workspace"
  },
  {
    "slug": "chemical-kinetics-calculator",
    "title": "Chemical Kinetics Calculator | Hashee Lab",
    "description": "Explore reaction rates, rate laws, reaction order, integrated rate equations, and Arrhenius temperature dependence.",
    "h1": "Chemical Kinetics Calculator",
    "intro": "Chemical kinetics studies how quickly reactions proceed and how rates depend on concentration, temperature, and reaction conditions. Kinetic parameters must be inferred from appropriate experimental data or a justified mechanism.",
    "sections": [
      [
        "Rate laws and reaction order",
        "A rate law relates reaction rate to reactant concentrations through experimentally determined orders and a rate constant. The exponents are not generally equal to balanced-equation coefficients unless a specific elementary-step model justifies that relationship."
      ],
      [
        "Integrated rate equations",
        "For common zero-, first-, and second-order models, integrating the differential rate law gives concentration-versus-time relationships. Selecting a model should be supported by data, not by choosing whichever equation is easiest to calculate."
      ],
      [
        "Temperature dependence",
        "The Arrhenius relationship describes how a rate constant varies with absolute temperature under its assumptions. Activation energy is estimated from suitable rate-constant measurements; extrapolation outside the measured range requires caution."
      ]
    ],
    "steps": [
      "Collect concentration or rate measurements with units and conditions.",
      "Compare candidate rate-law models against the experimental data.",
      "Estimate the rate constant and its units for the selected order.",
      "Check residuals, uncertainty, and whether temperature was controlled."
    ],
    "faq": [
      [
        "Can reaction order be read from the balanced equation?",
        "Not for an overall reaction in general. Reaction orders are determined experimentally or derived from a validated elementary mechanism."
      ],
      [
        "Does a larger activation energy always mean a slower reaction?",
        "At the same temperature and comparable prefactors, a larger activation energy generally reduces the rate constant, but the prefactor and mechanism also matter."
      ]
    ],
    "tool": "/analytical-calculator",
    "cta": "Open the analytical calculator"
  },
  {
    "slug": "ftir-spectrum-analyzer",
    "title": "FTIR Spectrum Analyzer | Hashee Lab",
    "description": "Learn how FTIR spectra, wavenumber regions, absorption bands, and sample context support functional-group interpretation.",
    "h1": "FTIR Spectrum Analyzer",
    "intro": "Fourier-transform infrared spectroscopy (FTIR) measures infrared absorption associated with molecular vibrational transitions. A spectrum can support functional-group assignments, but a band position alone rarely identifies a compound conclusively.",
    "sections": [
      [
        "Read the axes and data",
        "FTIR spectra commonly plot transmittance or absorbance against wavenumber in cm⁻¹. Confirm axis direction, baseline, resolution, sampling mode, and whether the data have been transformed or normalized before comparing spectra."
      ],
      [
        "Functional-group regions",
        "Broad regions can help identify likely O–H or N–H stretches, C–H stretches, triple bonds, carbonyl absorptions, and fingerprint-region features. Band ranges overlap and shift with hydrogen bonding, conjugation, phase, and molecular environment."
      ],
      [
        "Interpretation limits",
        "Water, carbon dioxide, sample preparation, ATR corrections, and baseline artifacts can affect spectra. Use multiple consistent bands and independent evidence; do not treat automated peak labels as definitive structural proof."
      ]
    ],
    "steps": [
      "Import or inspect calibrated wavenumber–intensity data.",
      "Check units, axis direction, baseline, and normalization.",
      "Identify prominent bands and compare multiple regions.",
      "Report candidate assignments with uncertainty and supporting evidence."
    ],
    "faq": [
      [
        "Can one FTIR peak identify a molecule?",
        "Usually not. Functional-group assignments are probabilistic and require multiple bands and supporting evidence."
      ],
      [
        "Why does the fingerprint region matter?",
        "It contains many coupled vibrational features that can help distinguish compounds when compared with reliable reference spectra."
      ]
    ],
    "tool": "/spectroscopy",
    "cta": "Open the spectroscopy studio"
  },
  {
    "slug": "nmr-spectrum-analyzer",
    "title": "NMR Spectrum Analyzer | Hashee Lab",
    "description": "Understand proton and carbon-13 NMR chemical shifts, integration, multiplicity, reference standards, and structural interpretation.",
    "h1": "NMR Spectrum Analyzer",
    "intro": "Nuclear magnetic resonance (NMR) spectroscopy probes nuclei in a magnetic field and provides information about chemical environments. Interpretation combines chemical shifts, signal counts, integrations, multiplicities, and experimental context.",
    "sections": [
      [
        "Chemical shifts and reference",
        "Chemical shifts are reported in parts per million (ppm) relative to a reference standard. Solvent, temperature, concentration, protonation state, and referencing errors can influence observed positions."
      ],
      [
        "¹H and ¹³C spectra",
        "Proton spectra can provide integration and splitting information; carbon-13 spectra report distinct carbon environments but are often not directly quantitative without suitable acquisition conditions. Equivalent nuclei and molecular symmetry affect the number of signals."
      ],
      [
        "Build an evidence-based assignment",
        "Check the molecular formula and degree of unsaturation, then compare the number and pattern of signals with plausible environments. Coupling patterns, exchangeable protons, overlap, and relaxation effects can complicate interpretation."
      ]
    ],
    "steps": [
      "Confirm nucleus, solvent, reference, field, and acquisition metadata.",
      "Identify signals and estimate chemical shifts and integrations where valid.",
      "Compare signal patterns with the proposed structure and formula.",
      "Document overlap, exchange, and other sources of uncertainty."
    ],
    "faq": [
      [
        "Are NMR chemical-shift ranges exact?",
        "No. They are approximate guides; substitution, solvent, conformation, temperature, and other effects can shift signals."
      ],
      [
        "Can carbon-13 peak heights be used as carbon counts?",
        "Not reliably in routine proton-decoupled spectra because relaxation and nuclear Overhauser effects can alter intensities."
      ]
    ],
    "tool": "/spectroscopy",
    "cta": "Open the spectroscopy studio"
  },
  {
    "slug": "molecular-structure-viewer",
    "title": "Molecular Structure Viewer | Hashee Lab",
    "description": "Explore molecular structure representations, SMILES, 2D depictions, 3D conformers, and the limits of computed molecular geometry.",
    "h1": "Molecular Structure Viewer",
    "intro": "Molecular structure viewers translate chemical identifiers and coordinate data into visual representations. A 2D depiction communicates connectivity; a 3D model shows one geometry and should be interpreted with its source and preparation method in mind.",
    "sections": [
      [
        "From identifiers to connectivity",
        "SMILES encodes molecular connectivity and stereochemical information in a text representation. Parsing and sanitization validate aspects of the representation, but a valid string does not by itself prove that a molecule is stable or experimentally observed."
      ],
      [
        "2D and 3D representations",
        "Two-dimensional drawings arrange atoms and bonds for readability. Three-dimensional coordinates represent a particular conformer, often generated or retrieved computationally. Flexible molecules can have many accessible conformations."
      ],
      [
        "Model provenance and limitations",
        "Inspect the source of coordinates, protonation state, bond orders, stereochemistry, and any optimization method. A rendered geometry is not a measured structure and may not represent the dominant solution conformation."
      ]
    ],
    "steps": [
      "Search by a chemical name, formula, or supported structure identifier.",
      "Check the parsed identity, formula, and stereochemical information.",
      "Choose a 2D depiction or available 3D conformer.",
      "Treat computed geometry as a model and record its provenance."
    ],
    "faq": [
      [
        "Is a 3D molecular model an experimental structure?",
        "Not necessarily. It may be a computed conformer or a database-provided coordinate set."
      ],
      [
        "Does a SMILES string uniquely describe every molecular detail?",
        "It can encode connectivity and stereochemistry, but may omit conformational, environmental, and experimental-state information."
      ]
    ],
    "tool": "/visualizer",
    "cta": "Open the molecular visualizer"
  }
];
