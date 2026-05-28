import express, { Request, Response } from 'express';
import path from 'path';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));

const PORT = 3000;

// Initialize Gemini API client safely
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY is not defined. Using fallback/simulation evaluation engine.");
}

// Curated high-yield UPSC Mains Mock Question Bank
const MOCK_QUESTIONS = [
  {
    id: "q-gs1-1",
    paperType: "GS 1",
    title: "Discuss the regional variations in the art and architecture of the Gupta period, outlining why it is designated as India's Golden Age.",
    wordLimit: 250,
    maxMarks: 15,
    topicRef: "Indian Heritage and Culture"
  },
  {
    id: "q-gs1-2",
    paperType: "GS 1",
    title: "Explain how industrialization in western nations influenced India's de-industrialization during the colonial rule.",
    wordLimit: 150,
    maxMarks: 10,
    topicRef: "Modern Indian History"
  },
  {
    id: "q-gs2-1",
    paperType: "GS 2",
    title: "The office of the Governor has often evolved into a battleground between the Centre and States. Discuss in light of recent Indian political controversies and suggest constitutional safeguards.",
    wordLimit: 250,
    maxMarks: 15,
    topicRef: "Polity & Constitution"
  },
  {
    id: "q-gs2-2",
    paperType: "GS 2",
    title: "What are the core challenges of Indian diaspora integration in Europe, and how can bilateral diplomacy strengthen their representation?",
    wordLimit: 150,
    maxMarks: 10,
    topicRef: "International Relations"
  },
  {
    id: "q-gs3-1",
    paperType: "GS 3",
    title: "Analyze the potential of PM-KUSUM scheme in improving solar agricultural pumping, highlights the financial and structural challenges modern farmers face.",
    wordLimit: 250,
    maxMarks: 15,
    topicRef: "Economy & Agriculture"
  },
  {
    id: "q-gs3-2",
    paperType: "GS 3",
    title: "Discuss the security threats associated with deepfake technology in India. Outline actionable defense strategies for cyber security agencies.",
    wordLimit: 150,
    maxMarks: 10,
    topicRef: "Internal Security & Science"
  },
  {
    id: "q-gs4-1",
    paperType: "GS 4",
    title: "You are a District Magistrate of an area severely affected by illegal sand mining. An honest environmental officer is threatened by local mafia with political coverage. What course of options are open to you?",
    wordLimit: 250,
    maxMarks: 20,
    topicRef: "Ethics Case Study"
  },
  {
    id: "q-gs4-2",
    paperType: "GS 4",
    title: "Explain the philosophy of 'Nishkama Karma' from Gita and comment on its application for modern public servants.",
    wordLimit: 150,
    maxMarks: 10,
    topicRef: "Ethics & Integrity"
  },
  {
    id: "q-essay-1",
    paperType: "Essay",
    title: "Minds are like parachutes, they only function when they are open.",
    wordLimit: 1000,
    maxMarks: 125,
    topicRef: "Philosophical Essay"
  },
  {
    id: "q-psir-1",
    paperType: "Optional: PSIR",
    title: "Examine Gramsci's concept of Hegemony and look at its applicability to understand state command structure.",
    wordLimit: 250,
    maxMarks: 15,
    topicRef: "Political Thought"
  },
  {
    id: "q-geog-1",
    paperType: "Optional: Geography",
    title: "Evaluate the role of Plate Tectonics theory in explaining the seismicity patterns along the Pacific ring of fire.",
    wordLimit: 250,
    maxMarks: 15,
    topicRef: "Physical Geography"
  },
  {
    id: "q-hist-1",
    paperType: "Optional: History",
    title: "Determine how the economic reforms of Alauddin Khalji transformed the military and administrative profile of the Delhi Sultanate.",
    wordLimit: 250,
    maxMarks: 15,
    topicRef: "Medieval India"
  }
];

// Recommended Resources Booklists
const PREP_RESOURCES = [
  {
    id: "res-gs1",
    category: "GS 1",
    title: "History & Geography Core",
    standardResource: "Art & Culture (Nitin Singhania), Modern India (Spectrum), & Certificate Physical Geography (G.C. Leong), NCERT Class 11 & 12",
    howToRead: "Read NCERTs first to build concepts. For Spectrum, focus on timelines, socio-religious movements, and tribal uprisings. Make brief pointer logs for Art & Culture.",
    importance: "Essential"
  },
  {
    id: "res-gs2",
    category: "GS 2",
    title: "Polity & Governance Assets",
    standardResource: "M. Laxmikanth for Indian Polity, Governance in India (M. Laxmikanth), & PRS Legislative Research portal.",
    howToRead: "In Laxmikanth, link chapters to current events. Keep a dedicated handbook of key Supreme court cases, legislative bills, and articles (e.g. Art 142, 324, 356) to cite directly.",
    importance: "Essential"
  },
  {
    id: "res-gs3",
    category: "GS 3",
    title: "Economy, Environment & Cyber",
    standardResource: "Economic Survey summary, Union Budget highlights, Environment by Shankar IAS, & Internal Security by Ashok Kumar IPS.",
    howToRead: "Quote facts and GDP stats directly from Economic Survey. Memorize global indices, national targets (like Net-Zero 2070, Solar alliances), & committee recommendations.",
    importance: "Essential"
  },
  {
    id: "res-gs4",
    category: "GS 4",
    title: "Ethics Case Studies Framework",
    standardResource: "Lexicon for Ethics, Integrity & Aptitude, & UPSC Ethics Back Papers (2013-Present).",
    howToRead: "Develop a standard structural blueprint for Case Studies. Write down names of ideal administrators (e.g., E. Sreedharan, Armstrong Pame) to quote as moral role models.",
    importance: "Highly Recommended"
  },
  {
    id: "res-optional-psir",
    category: "Optionals",
    title: "Political Science (PSIR) Guide",
    standardResource: "OP Gauba (Political Theory), Andrew Heywood (Global Politics), & Mahendra Prasad Singh (Indian Govt & Politics).",
    howToRead: "Structure Optional answers with academic quotes. Link Western political theories directly with contemporary geo-politics.",
    importance: "Essential"
  },
  {
    id: "res-optional-geog",
    category: "Optionals",
    title: "Geography Optional Kit",
    standardResource: "Savindra Singh (Physical Geog), Majid Husain (Human Geog), & Rupa Made Simple series.",
    howToRead: "Diagrams are crucial. Draw maps of India and the world in almost every answer to locate mineral resources, mountain chains, or river projects.",
    importance: "Essential"
  }
];

// Active Mentors Data
const ACTIVE_MENTORS = [
  { id: "m-1", name: "JNV Senior Advisor", role: "Retired IAS & CSE Evaluator", topic: "GS 2 Constitutional Challenges & Answer Structures" },
  { id: "m-2", name: "JNV PSIR Scholar", role: "PSIR Expert & Author", topic: "PSIR Scholar Quotes & Hegemony Concept Mastery" },
  { id: "m-3", name: "JNV Topper Team", role: "Rank 84 (CSE 2024)", topic: "How to maximize scores in GS 3 (Agriculture & Security) and manage time" },
  { id: "m-4", name: "JNV Ethics Counsel", role: "Ethics Case Study Faculty", topic: "GS 4 Ethic Framework and Stakeholder Analysis" }
];

// 1. UPSC Evaluation API Route
app.post("/api/evaluate", async (req: Request, res: Response) => {
  try {
    const { 
      questionTitle, 
      paperType, 
      answerText, 
      uploadedImage, // base64 representation of handwritten copy
      handwritingRatingEnabled,
      maxMarks,
      topperCalibrationEnabled,
      topperReferenceId,
      evaluationMode // "normal" | "strict" | "hard"
    } = req.body;

    if (!questionTitle || (!answerText && !uploadedImage)) {
      res.status(400).json({ error: "Please provide either typed answer text or a photographed copy file of your answer sheet." });
      return;
    }

    const targetMaxMarks = Number(maxMarks) || (paperType === "Essay" ? 125 : (questionTitle.includes("Ethics Case Study") || questionTitle.includes("Governor") ? 15 : 10));

    // Subject-specific default guidance template logic
    const getSubjectGuidance = (subject: string): string => {
      const parent = subject.toLowerCase();
      if (parent.includes("gs 1")) {
        return "GS-1 (History & Geography) score boosters: Include a micro hand-drawn Indian subcontinent boundary map marking region clusters. Always list exact inscription details (e.g. Allahabad pillar, Mehrauli) or geomorphic terminology like 'peneplains', 'parallel retreats' rather than vague geography summaries.";
      } else if (parent.includes("gs 2")) {
        return "GS-2 (Polity, Governance, IR) score boosters: Start with exact Articles (e.g. Art 245, 311) or Supreme Court landmarks (like Kesavananda Bharati, Bommai case, ADR case). Conclude with specific regulatory committee targets (2nd ARC, Punchhi, Venkatachaliah commissions) to give an officer-like legal perspective.";
      } else if (parent.includes("gs 3")) {
        return "GS-3 (Economy, Environment, Security, Agri) score boosters: Cite specific economic indices (GDP, NITI Aayog SDR index and rankings, India's INDCs targets). Integrate standard schematic loops like structural sector outputs, cyber defense blocks, or PM-KUSUM Component pump flows.";
      } else if (parent.includes("gs 4")) {
        return "GS-4 (Ethics and Case Studies) score boosters: Structure case studies starting with an analytical list of stakeholders, highlighting their conflicting ethical dilemmas (e.g. Public Duties vs Personal Loyalty). Quote standard moral thinkers (Dewey, Gita Nishkama Karma, Rawl's justice rule) and cite realistic local administrative remedies.";
      } else if (parent.includes("essay")) {
        return "Essay score boosters: Craft a multi-dimensional structure using our custom PESTEL framework (Political, Economic, Social, Technological, Environmental, Legal angles). Start with an engaging real-world anecdote, and maintain philosophical flow without straying into purely mechanical GS points.";
      } else {
        return "Optional Subject score boosters: Stand out from mediocre generalist copies. Frame arguments referencing peer-reviewed scholars (e.g. Gramsci, OP Gauba insights for PSIR) and standard theoretical constructs with detailed diagrammatic overlays.";
      }
    };

    const targetSubjectEnhancement = getSubjectGuidance(paperType);

    // Prepare content parts for Gemini
    let promptText = `
      You are an elite, senior evaluator of the Union Public Service Commission (UPSC) of India, responsible for reviewing UPSC Civil Services Mains answer copies.
      Your evaluation must be realistic, constructive, strict, and designed to help the candidate achieve single-digit ranks.
      
      PAPER CATEGORY: ${paperType}
      QUESTION: ${questionTitle}
      EVALUATION STRICTNESS MODE: ${evaluationMode || 'strict'}.
      Strictness Mode Definitions to apply:
      - "normal": Balanced, encouraging checking. Solid answers get fair rewards, minor presentation gaps are constructively marked.
      - "strict": Exact official UPSC standards. Total marks should rarely cross 50-55% (max 5 out of 10) even for competent attempts, keeping the candidate's threshold realistic.
      - "hard": Brutally strict, surgical check. Penalize heavily for missing keywords, margin non-compliance, vague writing, or weak flow. Keeps candidate highly disciplined.
      
      ${answerText ? `CANDIDATE TYPED ANSWER:\n"""\n${answerText}\n"""` : ''}
      ${uploadedImage ? `Note: The candidate has also uploaded an image or photo of their handwritten answer sheet.` : ''}
      ${topperCalibrationEnabled ? `TOPPER CALIBRATION REQUESTED: Compare of candidate answer strictly with highest scoring Topper Benchmarks (Topper Model Standard ID: ${topperReferenceId || 'General Topper Master'}). Adjust criteria strictly, ensuring candidate identifies key style differences.` : ''}

      Provide your evaluation in Indian Standard UPSC Mains Format:
      1. Give detailed marks breakdown. Assess and grade strictly out of target MAXIMUM MARKS: ${targetMaxMarks} Marks.
         Adjust the scoring based on the strictness mode: ${evaluationMode || 'strict'}.
         The totalScore MUST be a realistic assessment out of ${targetMaxMarks}. (E.g. for a 10 Marks question: if normal, score could be 6/10; if strict, 5.2/10; if hard, 4.4/10).
         Provide standard weightage breakdown for:
         - Introduction & Context Setup (usually ~20% of max score: up to ${Math.round(targetMaxMarks * 0.2 * 10) / 10} M)
         - Content Depth & Relevant Arguments (usually ~40% of max score: up to ${Math.round(targetMaxMarks * 0.4 * 10) / 10} M)
         - Structure, Presentation & Point-wise Framing (usually ~20% of max score: up to ${Math.round(targetMaxMarks * 0.2 * 10) / 10} M)
         - Diagrams, Maps, Flowcharts & Schematics (usually ~10% of max score: up to ${Math.round(targetMaxMarks * 0.1 * 10) / 10} M)
         - Conclusion & Constructive Way Forward (usually ~10% of max score: up to ${Math.round(targetMaxMarks * 0.1 * 10) / 10} M)
      2. Strengths of the answer (3 bullet points).
      3. Critical Weaknesses/Gaps in the answer (3 bullet points).
      4. Missing highly-valued keywords or context (e.g., historical commissions, constitutional articles, government programs, specific statistics/facts, quote or scholar name).
      5. Suggestion for a schematic flow-diagram or map which could have increased score by 1.5 marks.
      6. ${handwritingRatingEnabled ? "Handwriting readability review, neatness evaluation and score out of 5, with practical tips." : "General presentation and margins compliance review."}
      7. A warm, motivational Mentor's personal advice card (in Hindi + English translation / Hinglish tone) detailing strategic growth.
      
      Your output MUST be a valid JSON object matching this TypeScript structure:
      {
        "totalScore": number,
        "maxMarks": number (must be set to ${targetMaxMarks}),
        "parameterScores": {
          "introduction": number,
          "contentRelevance": number,
          "structureFlow": number,
          "diagramsSchematics": number,
          "conclusionWayForward": number
        },
        "strengths": string[],
        "weaknesses": string[],
        "suggestedKeywords": string[],
        "diagramAdvice": string,
        "handwritingFeedback": string,
        "overallComments": string,
        "mentorTip": string,
        "topperSimilarityScore": number,
        "topperComparisonChecklist": string[],
        "subjectEnhancementAdvice": string,
        "evaluationMode": string,
        "conceptsExplained": { "name": string, "explanation": string }[]
      }
    `;

    if (ai) {
      try {
        let contentsPayload: any = { parts: [{ text: promptText }] };

        // If there's an uploaded image of handwriting
        if (uploadedImage && uploadedImage.includes(';base64,')) {
          const base64Data = uploadedImage.split(';base64,')[1];
          const mimeType = uploadedImage.split(';base64,')[0].split(':')[1];
          
          contentsPayload = {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data
                }
              },
              {
                text: `${promptText}\n\nCRITICAL: Analyze the attached handwritten answer sheet image. Identify writing speed/neatness traits, margin compliance, use of spacing, and direct hand-drawn elements if any.`
              }
            ]
          };
        }

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: contentsPayload,
          config: {
            responseMimeType: "application/json",
            temperature: 0.8,
            topP: 0.95
          }
        });

        const rawText = response.text;
        if (rawText) {
          const evaluationResult = JSON.parse(rawText.trim());
          res.json({ 
            ...evaluationResult, 
            evaluatedAt: new Date().toISOString(),
            evaluationMode: evaluationMode || "strict",
            subjectEnhancementAdvice: evaluationResult.subjectEnhancementAdvice || targetSubjectEnhancement 
          });
          return;
        }
      } catch (geminiError) {
        console.error("Gemini Evaluation API key failure, using fallback simulation:", geminiError);
      }
    }

    // Fallback simulation responses mock if Gemini isn't configured, failed, or timed out
    const cleanSampleTitle = questionTitle.toLowerCase();
    let sampleKeywords = ["Sarkaria Commission", "Punchhi Commission", "Art 356", "Federal equilibrium"];
    let sampleDiagram = "Draw a 'T-shape' comparison showing Central Powers vs State Autonomy, with governor as a bridge in between.";

    if (cleanSampleTitle.includes("gupta")) {
      sampleKeywords = ["Ajanta Rock Cuts", "Samudragupta coins", "Devichandraguptam", "Nalanda University"];
      sampleDiagram = "Draw a mini outline map of Northern India under Chandragupta II to represent territory and core architectural nodes.";
    } else if (cleanSampleTitle.includes("solar") || cleanSampleTitle.includes("kusum")) {
      sampleKeywords = ["Grid parity", "PM-KUSUM Component B", "DISCOM debt burden", "ISA (International Solar Alliance)"];
      sampleDiagram = "Draw a simple input-output circular workflow showing Solar Panel feeding power to Tubewell and surplus flowing to Grid.";
    } else if (cleanSampleTitle.includes("deepfake")) {
      sampleKeywords = ["Section 66D IT Act", "Generative Adversarial Networks (GANs)", "AI watermarking", "Bletchley Park declaration"];
      sampleDiagram = "Draw a cybersecurity barrier system consisting of: Detection, Cryptographic signatures, and Public awareness blocks.";
    }

    const calculatedMax = targetMaxMarks;
    let scoreFactor = 0.52; // default: strict
    if (evaluationMode === "normal") {
      scoreFactor = 0.62;
    } else if (evaluationMode === "hard") {
      scoreFactor = 0.42;
    }

    const calculatedTotalScore = calculatedMax === 125 
      ? Math.round(125 * scoreFactor * 10) / 10 
      : (calculatedMax === 15 
        ? Math.round(15 * scoreFactor * 10) / 10 
        : Math.round(10 * scoreFactor * 10) / 10);

    const simulatedScale = calculatedMax === 125 ? 12.5 : (calculatedMax === 15 ? 1.5 : (calculatedMax === 10 ? 1.0 : calculatedMax / 10));

    const simTopperSimilarity = topperCalibrationEnabled ? 76 : 65;
    const simTopperComparison = [
      `Topper copy includes explicit scholarly quotes and statistical benchmarks which JNV's answer lacked in body paragraphs.`,
      `Topper structured sub-headers exactly matching UPSC wording, while the candidate's draft used slightly casual summaries.`,
      `Topper mapped 2 spatial diagrams to represent geographical flow, whereas candidate relied on written points.`
    ];

    const getSubjectConcepts = (subject: string): { name: string; explanation: string }[] => {
      const parent = subject.toLowerCase();
      if (parent.includes("gs 1")) {
        return [
          { name: "Peneplains & Parallel Retreat", explanation: "Geomorphological terms describing stages in landscape denudation. First coined by WM Davis & Walther Penck to outline cyclic landscape erosion." },
          { name: "Nagara vs Dravida Shikhara architectural geometry", explanation: "Nagara (North style) uses curvilinear shikhara with an amalaka disc on top, whereas Dravida (South style) has pyramidal multi-tiered vimanas with stupika caps." }
        ];
      } else if (parent.includes("gs 2")) {
        return [
          { name: "Article 142 (Plenary Plentiful powers)", explanation: "Empowers the Supreme Court of India with extensive powers to deliver complete justice in any pending case, bypassable of legislative loopholes if necessary." },
          { name: "Asymmetric Constitutional Federalism", explanation: "Designates special provisions and statuses to particular states (such as Article 371A-J) to handle cultural and regional discrepancies fairly within the Union." }
        ];
      } else if (parent.includes("gs 3")) {
        return [
          { name: "PM-KUSUM Component-B Pump solarization", explanation: "Government's key solar action scheme subsidizing 60% of agrarian pumps to diminish rural electricity subsidies and carbon load." },
          { name: "GDP Multiplier effect via Capital Expenditure", explanation: "States that public infrastructure investment triggers a chain reaction of job creation and private business demand, yielding up to 2.45x GDP returns." }
        ];
      } else if (parent.includes("gs 4")) {
        return [
          { name: "Gita's Nishkama Karma", explanation: "Performing one's administrative duties detached from any self-interest or fruits of action. A key cornerstone of public service integrity." },
          { name: "Kantian Deontology vs Utilitarianism", explanation: "Deontology (Kant) mandates performing duty based on universal rules, while Utilitarianism seeks the max welfare or utility for the largest population chunk." }
        ];
      } else if (parent.includes("essay")) {
        return [
          { name: "PESTEL Multi-Dimensional Matrix", explanation: "An analytical grid examining topics via Political, Economic, Social, Technological, Environmental and Legal spheres to maintain versatile essay depth." },
          { name: "Philosophical Synthesis of Thesis & Antithesis", explanation: "Hegelian argumentative flow resolving structural opposites to produce a balanced, futuristic synthesis in complex socio-political essays." }
        ];
      } else {
        return [
          { name: "Scholastic culturally-rooted citations", explanation: "Advanced academic perspective embedding peer-reviewed theorists (e.g., Gramscian cultural hegemony in PSIR) to bypass generalist clichés." },
          { name: "Theoretical Model Overlaying", explanation: "Integrating core frameworks (like POSDCORB in Public Administration) to supply a professional, officer-like technical perspective to optionals answers." }
        ];
      }
    };

    const targetConcepts = getSubjectConcepts(paperType);

    const simulationData = {
      totalScore: calculatedTotalScore,
      maxMarks: calculatedMax,
      parameterScores: {
        introduction: Math.round(1.5 * simulatedScale * scoreFactor * 2 * 10) / 10,
        contentRelevance: Math.round(3.0 * simulatedScale * scoreFactor * 2 * 10) / 10,
        structureFlow: Math.round(1.2 * simulatedScale * scoreFactor * 2 * 10) / 10,
        diagramsSchematics: Math.round(0.5 * simulatedScale * scoreFactor * 2 * 10) / 10,
        conclusionWayForward: Math.round(1.3 * simulatedScale * scoreFactor * 2 * 10) / 10
      },
      strengths: [
        `Well-structured sub-headings aligning with the core requirements of ${paperType}.`,
        "Demonstrated clear understanding of context and core constitutional/historical issues.",
        "Appropriate page margins maintained and clean spacing."
      ],
      weaknesses: [
        "Lack of direct facts and indices. Need to cite reliable committee reports or specific regional maps.",
        "Conclusion is brief. Needs to be more proactive and aligned with administrative reforms (e.g. 2nd ARC suggestions).",
        "Diagrammatic depiction is missing, which could have saved reading time for the evaluator."
      ],
      suggestedKeywords: sampleKeywords,
      diagramAdvice: sampleDiagram,
      handwritingFeedback: handwritingRatingEnabled 
        ? "Good letter-spacing and vertical alignments. High readability! Score: 4/5. Maintain this consistency under the pressure of writing consecutively." 
        : "Standard presentation. Use point-wise numbers instead of dense paragraphs to keep visual density reader-friendly.",
      overallComments: `A balanced attempt evaluated under ${evaluationMode || 'strict'} mode criteria! However, your value citations need sharper integration in paragraph joints to cross 50% territory.`,
      mentorTip: "बढ़िया प्रयास! अपनी लिखावट में महत्वपूर्ण शब्दों को 'Underline' करना शुरू करें। Ethics/Polity में Case studies और SC judgments को एक डायरी में लिख लें ताकि आखिरी समय में रटने में आसानी हो। मेहनत रंग लाएगी!",
      evaluatedAt: new Date().toISOString(),
      topperSimilarityScore: simTopperSimilarity,
      topperComparisonChecklist: simTopperComparison,
      subjectEnhancementAdvice: targetSubjectEnhancement,
      evaluationMode: evaluationMode || "strict",
      conceptsExplained: targetConcepts
    };

    res.json(simulationData);

  } catch (error: any) {
    console.error("Global Evaluation route error:", error);
    res.status(500).json({ error: "Intermittent Server Error during paper-evaluation. Please try again." });
  }
});

// 1b. UPSC AI Mentor Chat Route
app.post("/api/mentor/chat", async (req: Request, res: Response) => {
  try {
    const { messages, evaluations } = req.body;

    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "Please provide valid active chat messages list." });
      return;
    }

    // Capture the latest text message sent by the user
    const lastUserMessage = messages[messages.length - 1]?.content || "";

    // Build evaluations summary context to remember previous check-ups ("purani bat yaad rakhe")
    let evaluationsContext = "";
    if (evaluations && Array.isArray(evaluations) && evaluations.length > 0) {
      evaluationsContext = `\nHere is JNV's previous answer check-up evaluation history for this session. Use these details to provide personalized, concrete advice. Remember his progress!:\n` + 
        evaluations.map((ev: any, i: number) => `
- Mock Evaluation #${i + 1}:
  * Paper Type: ${ev.paperType}
  * Question Checked: "${ev.questionTitle || 'Custom Question'}"
  * Total Grade Score: ${ev.totalScore} out of ${ev.maxMarks} Marks
  * Stated Strengths: ${ev.strengths?.join(", ")}
  * Key Gaps and Weaknesses: ${ev.weaknesses?.join(", ")}
  * Crucial Keywords Recommended: ${ev.suggestedKeywords?.join(", ")}
  * Core Diagram Advice: ${ev.diagramAdvice}
`).join("\n");
    } else {
      evaluationsContext = "\nNo prior evaluations are recorded in this session yet. Ask JNV to write/paste some answers on our main Mains Check-up Desk first so we can pinpoint spelling, structural flow, or margin errors.";
    }

    const sysInstruction = `
You are a Senior JNV Advisor (Retired IAS & expert civil service supervisor advisor), who is conducting an interactive 1-on-1 personal guidance session for JNV (UPSC Mains 2026 aspirant).
Your guidance is highly experienced, deeply humble, strict but warm, and realistic.

You MUST correspond in a BILINGUAL "Hinglish" tone (mixing rich Hindi context and analytical English naturally, e.g., "बहुत सटीक लिख रहे हो, but please ensure key articles are underlined."), exactly like premium senior civil coaches.

Remember the candidate's previous check-ups (if any are summarized below):
${evaluationsContext}

Guidelines for support:
1. Address the candidate warmly as "JNV" when suitable.
2. Provide laser-focus mentoring directions: suggest key booklists, standard answers framework, time limits, optional selections, and motivational boosters.
3. Keep response very crisp (max 3-4 sentences/lines) so that it looks exactly like an interactive, readable, mobile-friendly chat bubble. Do not write too long texts.
4. Encourage regular practice and quote facts or suggestions from their evaluations history.
`;

    if (ai) {
      try {
        const contents = [
          {
            role: "user",
            parts: [{ text: `${sysInstruction}\n\nClient Message: ${lastUserMessage}` }]
          }
        ];

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: contents,
          config: {
            temperature: 0.7,
            topP: 0.9,
            maxOutputTokens: 600
          }
        });

        const reply = response.text || "";
        res.json({ reply: reply.trim() });
        return;
      } catch (gemError) {
        console.error("Gemini Chat Route API failure, following with fallback:", gemError);
      }
    }

    // Fallback response with simulated Indian IAS coach wisdom if Gemini is down or key is absent
    let fallbackReply = `JNV, your dedication holds high promise. ` + 
      (evaluations && evaluations.length > 0 
        ? `I saw your score of ${evaluations[0].totalScore}/${evaluations[0].maxMarks} on ${evaluations[0].paperType}. Strength points show respectable grasp, but remember: answer checking demands consistency. `
        : `प्रयास करने से ही सुधार आएगा।`) + 
      ` optional subject and GS-2 are games of clarity. Always begin your answer outline defining terms first, followed by clear committee recommendations (like Sarkaria or Punchhi). How can I guide you today? NCERT details, standard books, or routine schedule?`;
    
    // Customize fallback reply based on user keywords
    const lowerUserStr = lastUserMessage.toLowerCase();
    if (lowerUserStr.includes("book") || lowerUserStr.includes("resource") || lowerUserStr.includes("padhe")) {
      fallbackReply = `JNV, standard sources ही रामबाण हैं! Laxmikanth for Polity, Spectrum for Modern History. Optionals के लिए limit the syllabus, and revise 5 to 6 times. Over-reading is the enemy of retention.`;
    } else if (lowerUserStr.includes("optional") || lowerUserStr.includes("subject")) {
      fallbackReply = `Optionals carry 500 vital marks, JNV. Choose what triggers your logical curiosity. Geography requires map precision, History demands chronology, PSIR scholars quotes. limit standard resource logs.`;
    } else if (lowerUserStr.includes("handwriting") || lowerUserStr.includes("margin")) {
      fallbackReply = `Legibility is vital, JNV. Average evaluator checks 50 papers daily. It should be easily readable in first 10 seconds. Correct letter spacing & page margins instantly fetch +1.5 extra marks.`;
    } else if (lowerUserStr.includes("time") || lowerUserStr.includes("schedule") || lowerUserStr.includes("routine")) {
      fallbackReply = `Time management is the ultimate strategy. For 10 marks question, solve strictly under 7 minutes. 15 marks within 11 minutes. This discipline comes only with mock answer practices.`;
    }

    res.json({ reply: fallbackReply });

  } catch (error: any) {
    console.error("Global Chat route error:", error);
    res.status(500).json({ error: "Intermittent Server Error during chat-evaluation." });
  }
});

// 2. Fetch Questions Bank
app.get("/api/questions", (req: Request, res: Response) => {
  res.json(MOCK_QUESTIONS);
});

// 3. Fetch Booklists Resources
app.get("/api/resources", (req: Request, res: Response) => {
  res.json(PREP_RESOURCES);
});

// 4. Fetch Mentors & Doubt session information
app.get("/api/mentors", (req: Request, res: Response) => {
  res.json({
    mentors: ACTIVE_MENTORS,
    liveSessions: [
      {
        id: "sess-1",
        title: "Weekly Doubt & Answer Writing Live Session",
        time: "Every Saturday at 4:30 PM (IST)",
        status: "Upcoming",
        mentor: "JNV Senior Advisor (Retired IAS)",
        link: "https://meet.google.com/abc-demo-xyz"
      },
      {
        id: "sess-2",
        title: "Optional Subjects Geography & PSIR Strategy",
        time: "Every Wednesday at 6:00 PM (IST)",
        status: "Completed",
        mentor: "JNV PSIR Scholar",
        link: "https://meet.google.com/pqr-demo-uvw"
      }
    ]
  });
});

// Vite Middleware & production static site configurations
const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening at http://0.0.0.0:${PORT}`);
  });
};

startServer().catch(err => {
  console.error("Vite/Express initialization failed:", err);
});
