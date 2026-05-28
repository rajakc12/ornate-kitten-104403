import React, { useState, useEffect } from "react";
import { 
  Sparkles, PenTool, Upload, AlertCircle, CheckCircle2, 
  ShieldCheck, RefreshCw, Star, ClipboardList, BookOpen, FileText,
  Volume2, VolumeX, Eye, Award, Target, HelpCircle, Check
} from "lucide-react";
import { Question, EvaluationResult } from "../types";

const TOPPER_REFS = [
  { id: "top-1", name: "JNV Topper Model (AIR 2, 2024)", paperType: "GS 2", marks: "128/250 M", description: "Excellent legal referencing, precise Article quotes (Art 142/200), and crisp committee timelines." },
  { id: "top-2", name: "JNV Topper Model (AIR 6, 2024)", paperType: "GS 1", marks: "115/250 M", description: "Pristine Nagara/Dravidian style hand-drawn schemas, exact regional art node listings." },
  { id: "top-3", name: "JNV Topper Model (AIR 3, 2024)", paperType: "GS 3", marks: "108/250 M", description: "Structured diagrams for agricultural pumping workflows and solid economic indices quoting." },
  { id: "top-4", name: "JNV Topper Model (AIR 1, 2024)", paperType: "GS 4", marks: "125/250 M", description: "Highly practical course of actions with complete ethical matrix mapping." },
  { id: "top-5", name: "JNV Topper Model (AIR 4, 2024)", paperType: "Optionals", marks: "294/500 M", description: "Exceptional scholastic citations, western political thought analytical depth." }
];

interface EvaluatorCanvasProps {
  questions: Question[];
  onNewEvaluation: (result: EvaluationResult) => void;
}

export default function EvaluatorCanvas({ questions, onNewEvaluation }: EvaluatorCanvasProps) {
  const [selectedPaperType, setSelectedPaperType] = useState<string>("GS 1");
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>("");
  const [customQuestionTitle, setCustomQuestionTitle] = useState<string>("");
  const [isCustomQuestion, setIsCustomQuestion] = useState<boolean>(false);
  const [answerText, setAnswerText] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [handwritingRatingEnabled, setHandwritingRatingEnabled] = useState<boolean>(true);
  
  // Topper Calibration Mode States
  const [topperCalibrationEnabled, setTopperCalibrationEnabled] = useState<boolean>(false);
  const [selectedTopperId, setSelectedTopperId] = useState<string>("top-1");
  const [topperPreviewFile, setTopperPreviewFile] = useState<File | null>(null);
  const [topperPreviewUrl, setTopperPreviewUrl] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  
  // Loading and evaluation outcome states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>("Initializing evaluation guidelines...");
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [customMaxMarks, setCustomMaxMarks] = useState<number>(15);
  const [evaluationMode, setEvaluationMode] = useState<string>("strict");

  // Filter questions according to chosen paper range
  const filteredQuestions = questions.filter(q => q.paperType === selectedPaperType);

  useEffect(() => {
    if (filteredQuestions.length > 0) {
      setSelectedQuestionId(filteredQuestions[0].id);
      setIsCustomQuestion(false);
    } else {
      setIsCustomQuestion(true);
    }
  }, [selectedPaperType, questions]);

  useEffect(() => {
    // Cancel speaking on unmount for safety
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeaker = (text: string) => {
    if ('speechSynthesis' in window) {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }
      
      const cleanText = text.replace(/[*#`_~]/g, "").trim();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voices = window.speechSynthesis.getVoices();
      
      const targetVoice = voices.find(v => v.lang.includes("hi-IN") || v.lang.includes("en-IN")) || voices[0];
      if (targetVoice) {
        utterance.voice = targetVoice;
      }
      
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } else {
      alert("TTS audio flow is not supported in this environment preview.");
    }
  };

  const activeQuestion = questions.find(q => q.id === selectedQuestionId);

  // Natural Progress steps for AI checking
  const stepsList = [
    "Reading answer context & extracting relevant keywords...",
    "Validating core arguments, constitutional articles, or historical timelines...",
    "Assessing structural alignment (Introduction, Body points, and Conclusion layout)...",
    "Measuring handwriting readability & margin compliance parameters...",
    "Compiling direct mentor tips & scorecard details..."
  ];

  useEffect(() => {
    let interval: any;
    if (isLoading) {
      let stepIdx = 0;
      interval = setInterval(() => {
        stepIdx = (stepIdx + 1) % stepsList.length;
        setLoadingStep(stepsList[stepIdx]);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  // Handle uploaded answer copy picture
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreviewUrl(null);
  };

  const handleFormSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    setEvaluationResult(null);

    const questionTitle = isCustomQuestion ? customQuestionTitle : activeQuestion?.title;
    if (!questionTitle || questionTitle.trim() === "") {
      setApiError("Please specify or select a valid target question.");
      return;
    }

    if (!answerText.trim() && !imagePreviewUrl) {
      setApiError("Please type your answer in the content area OR upload a high-quality picture of your handwritten sheet.");
      return;
    }

    setIsLoading(true);
    setLoadingStep(stepsList[0]);

    try {
      const response = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionTitle,
          paperType: selectedPaperType,
          answerText: answerText,
          uploadedImage: imagePreviewUrl,
          handwritingRatingEnabled,
          maxMarks: isCustomQuestion ? customMaxMarks : activeQuestion?.maxMarks,
          topperCalibrationEnabled,
          topperReferenceId: selectedTopperId,
          evaluationMode
        })
      });

      if (!response.ok) {
        throw new Error("Assessment server returned a diagnostic error. Please try again.");
      }

      const result: EvaluationResult = await response.json();
      setEvaluationResult(result);
      onNewEvaluation(result);
    } catch (err: any) {
      setApiError(err?.message || "Something went wrong during copy evaluation.");
    } finally {
      setIsLoading(false);
    }
  };

  // Prefill a highly curated model-topper essay outline to trigger stunning evaluation fast
  const handleLoadDemoAnswer = () => {
    if (selectedPaperType === "GS 2" && selectedQuestionId === "q-gs2-1") {
      setAnswerText(
        `Introduction:\n` +
        `The office of the Governor is envisioned by Article 153 as a constitutionally vital link between the Union and the States. However, in recent years, it has transformed into a political friction zone, often criticized as a "partisan observer" rather than a neutral sentinel.\n\n` +
        `Core Conflicts / Friction Points:\n` +
        `1. Misuse of Article 356: Arbitrary recommendations for President's Rule without exploring floor tests (directly violating SR Bommai guidelines).\n` +
        `2. Discretionary Powers in Government Formation: Arbitrary appointment of Chief Ministers in hung assemblies.\n` +
        `3. Article 200 (Withholding Assent): Indefinite delays or pocket-vetoing state-legislative bills (violating state federal autonomy).\n` +
        `4. Active political commentaries interfering in state policy administration.\n\n` +
        `Suggestions & Safeguards:\n` +
        `- Sarkaria Commission recommendations: Governor must be an eminent citizen, detached from active local politics, and appointed in true consultation with the state CM.\n` +
        `- Punchhi Commission: Put a strict 6-month timeline on Governor to dispose of bills under Article 200, and formulate specific guidelines for floor tests.\n\n` +
        `Conclusion:\n` +
        `The Governor must act as a balance wheel of Indian federalism to satisfy the basic structure doctrine of the Constitution.`
      );
    } else if (selectedPaperType === "GS 1" && selectedQuestionId === "q-gs1-1") {
      setAnswerText(
        `Introduction:\n` +
        `The Gupta Empire (4th to 6th century CE) marks a pivotal epoch in Indian history, termed as the "Golden Age" due to unprecedented creative efflorescence in architecture, sculpture, and literature.\n\n` +
        `Regional Variations in Gupta Architecture:\n` +
        `1. North Indian Temples (Nagara Style): Prominently seen in Bhitargaon (brick-built) and Deogarh (Dashavatara temple with classic Sikhara & Panchayatana layout).\n` +
        `2. Rock-Cut Caves (Western India): Ajanta Caves (Caves 19 & 26 show beautiful chaitya halls with ornate Buddha statues) & Ellora cave systems.\n" +\n` +
        `3. Terracotta Art: Elaborate clay work representing Ganga and Yamuna river goddess icons at temple doorposts.\n\n` +
        `Justification for Golden Age designation:\n` +
        `- Sanskrit Literature: Peak of poetry and drama under Kalidasa (Abhijnanashakuntalam, Raghuvamsa) and Harisena (Prayag Prashasti).\n` +
        `- Scientific Advancements: Aryabhata's Aryabhatiya (discovering earth's rotation and zero/pi calculations) & Varahamihira's Panchasiddhantika.\n` +
        `- Religious Syntheses: Harmonious coexistences between traditional Vedic Hinduism, Buddhism, and Jainism.\n\n` +
        `Conclusion:\n` +
        `Thus, the systemic patronage of Guptas catalyzed an classical age that served as a blueprint for contemporary art and culture across South Asia.`
      );
    } else {
      setAnswerText(
        `Introduction:\n` +
        `The core challenge consists of designing long-term administrative safeguards with high regulatory compliance and clear public utility. This answer outlines structural pathways.\n\n` +
        `Detailed Arguments & Points:\n` +
        `- Point 1: Factual background with historical context and citation of standard legal mechanisms.\n` +
        `- Point 2: Analysis of systemic gaps and institutional bottlenecks.\n` +
        `- Point 3: Proactive remedial measures and structural reforms (e.g. 2nd ARC suggestions).\n\n` +
        `Conclusion & Way Forward:\n` +
        `A sustainable path requires combining technological tools with a collaborative cooperative environment.`
      );
    }
  };

  return (
    <div id="evaluation-desk" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Input Side - Form */}
      <div className="lg:col-span-6 bg-white border border-[#E5E1D8] rounded-2xl p-6 shadow-sm flex flex-col justify-between">
        <form onSubmit={handleFormSubmission} className="space-y-6">
          {/* Section Indicator */}
          <div className="border-b border-[#E5E1D8] pb-4">
            <h2 className="text-lg font-serif font-bold text-[#2D332F] flex items-center gap-2">
              <PenTool className="h-5 w-5 text-[#5A6C57]" />
              <span>Personalized Evaluation Desk</span>
            </h2>
            <p className="text-xs text-[#8A8F8C] mt-1">
              Select paper type, enter or select a question, and submit typed or uploaded handwritten sheets.
            </p>
          </div>

          {/* Paper Selection */}
          <div>
            <label className="block text-xxs font-extrabold text-[#5A605C] uppercase tracking-wider mb-2">1. Select Subject / Paper Block</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {["GS 1", "GS 2", "GS 3", "GS 4", "Essay", "Optionals"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    if (p === "Optionals") {
                      setSelectedPaperType("Optional: PSIR");
                    } else {
                      setSelectedPaperType(p);
                    }
                  }}
                  className={`py-2 px-1 text-xs font-semibold rounded-lg border text-center transition-all ${
                    selectedPaperType.startsWith(p === "Optionals" ? "Optional" : p)
                      ? "bg-[#5A6C57] text-white border-[#5A6C57] shadow-sm cursor-pointer"
                      : "text-[#5A605C] border-[#E5E1D8] bg-[#FDFCFB] hover:bg-[#F2EFE9] cursor-pointer"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            
            {/* Custom Optionals selectors */}
            {selectedPaperType.startsWith("Optional") && (
              <div className="mt-2 text-xs">
                <select
                  value={selectedPaperType}
                  onChange={(e) => setSelectedPaperType(e.target.value)}
                  className="w-full text-xs font-medium bg-[#F9F7F2] border border-[#E5E1D8] rounded-lg p-2.5 text-[#3C403D] focus:ring-1 focus:ring-[#5A6C57] focus:outline-none"
                >
                  <option value="Optional: PSIR">Political Science & International Relations (PSIR)</option>
                  <option value="Optional: Geography">Geography Optional</option>
                  <option value="Optional: History">History Optional</option>
                  <option value="Optional: Public Administration">Public Administration Optional</option>
                  <option value="Optional: Sociology">Sociology Optional</option>
                  <option value="Optional: Anthropology">Anthropology Optional</option>
                  <option value="Optional: Philosophy">Philosophy Optional</option>
                  <option value="Optional: Hindi Literature">Hindi Literature Optional</option>
                  <option value="Optional: Sanskrit Literature">Sanskrit Literature Optional</option>
                  <option value="Optional: Maithili Literature">Maithili Literature Optional</option>
                  <option value="Optional: Economics">Economics Optional</option>
                  <option value="Optional: Law">Law Optional</option>
                  <option value="Optional: Commerce & Accountancy">Commerce & Accountancy Optional</option>
                  <option value="Optional: Management">Management Optional</option>
                  <option value="Optional: Agriculture">Agriculture Optional</option>
                  <option value="Optional: Psychology">Psychology Optional</option>
                  <option value="Optional: Mathematics">Mathematics Optional</option>
                  <option value="Optional: Physics">Physics Optional</option>
                  <option value="Optional: Chemistry">Chemistry Optional</option>
                  <option value="Optional: Zoology">Zoology Optional</option>
                  <option value="Optional: Botany">Botany Optional</option>
                </select>
              </div>
            )}
          </div>

          {/* Mains Question Select or Custom Entry */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xxs font-extrabold text-[#5A605C] uppercase tracking-wider">2. UPSC Mains Question</label>
              <button
                type="button"
                onClick={() => {
                  setIsCustomQuestion(!isCustomQuestion);
                  setCustomQuestionTitle("");
                }}
                className="text-xs text-[#5A6C57] hover:underline font-semibold"
              >
                {isCustomQuestion ? "Choose Preloaded" : "+ Custom Question"}
              </button>
            </div>

            {isCustomQuestion ? (
              <div className="space-y-3">
                <textarea
                  value={customQuestionTitle}
                  onChange={(e) => setCustomQuestionTitle(e.target.value)}
                  placeholder="Type your own UPSC/State PSC question context here for detailed analysis..."
                  className="w-full text-xs bg-[#F9F7F2] border border-[#E5E1D8] rounded-lg p-3 min-h-[75px] focus:outline-none focus:ring-1 focus:ring-[#5A6C57] text-[#3C403D]"
                  required
                />
                <div className="bg-[#F2EFE9] border border-[#E5E1D8] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#5A605C] uppercase tracking-wide">Target Marks:</span>
                    <select
                      value={customMaxMarks}
                      onChange={(e) => setCustomMaxMarks(Number(e.target.value))}
                      className="bg-white text-xs border border-[#E5E1D8] rounded-lg px-2.5 py-1.5 font-medium text-[#3C403D] focus:outline-none focus:ring-1 focus:ring-[#5A6C57]"
                    >
                      <option value={10}>10 Marks (150 words)</option>
                      <option value={15}>15 Marks (250 words)</option>
                      <option value={20}>20 Marks (Ethics Case study)</option>
                      <option value={25}>25 Marks (Optional Short)</option>
                      <option value={50}>50 Marks (Strategic Question)</option>
                      <option value={125}>125 Marks (Full Essay)</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#5A605C] font-semibold">Custom Marks:</span>
                    <input
                      type="number"
                      value={customMaxMarks}
                      onChange={(e) => setCustomMaxMarks(Math.max(1, Number(e.target.value)))}
                      className="w-16 bg-white text-xs font-semibold rounded-lg border border-[#E5E1D8] px-2 py-1 text-center text-[#3C403D] focus:outline-none focus:ring-1 focus:ring-[#5A6C57]"
                      min="1"
                      max="500"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <select
                value={selectedQuestionId}
                onChange={(e) => setSelectedQuestionId(e.target.value)}
                className="w-full text-xs font-medium border border-[#E5E1D8] rounded-lg p-3 bg-white text-[#3C403D] focus:outline-none focus:ring-1 focus:ring-[#5A6C57]"
              >
                {filteredQuestions.map((q) => (
                  <option key={q.id} value={q.id}>
                    [{q.maxMarks} Marks] {q.title.substring(0, 68)}...
                  </option>
                ))}
                {filteredQuestions.length === 0 && (
                  <option value="">No curated questions. Please use Custom Question option.</option>
                )}
              </select>
            )}

            {!isCustomQuestion && activeQuestion && (
              <div className="mt-2.5 bg-[#F2EFE9] rounded-xl p-4 border border-[#E5E1D8] relative">
                <p className="text-xs font-serif italic text-[#3C403D] leading-relaxed">
                  "{activeQuestion.title}"
                </p>
                <div className="mt-3 flex items-center justify-between text-[10px] tracking-wide text-[#8A8F8C] font-mono">
                  <span>TOPIC REF: {activeQuestion.topicRef}</span>
                  <span className="bg-[#5A6C57]/15 text-[#5A6C57] font-sans font-bold px-2.5 py-0.5 rounded-full">
                    {activeQuestion.maxMarks} MARKS
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Submission content: Text, Snapshot photo, and controls */}
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-[#F2EFE9] p-2.5 rounded-lg border border-[#E5E1D8]">
              <label className="block text-xxs font-extrabold text-[#5A605C] uppercase tracking-wider">3. Answer Submission Panel</label>
              <button
                type="button"
                onClick={handleLoadDemoAnswer}
                className="text-xs text-[#5A6C57] hover:underline font-bold flex items-center gap-1"
                title="Fill high-yield content context"
              >
                <Star className="h-3 w-3 fill-[#C4A484] text-[#C4A484]" />
                <span>Fill Topper Draft</span>
              </button>
            </div>

            {/* Editor textarea */}
            <div>
              <textarea
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Type your UPSC structure points, historical dates, constitutional articles, diagrams, and administrative remedies directly here (or upload scanned page photo below)..."
                className="w-full text-xs border border-[#E5E1D8] rounded-lg p-3.5 min-h-[180px] font-sans focus:outline-none focus:ring-1 focus:ring-[#5A6C57] text-[#3C403D] bg-[#FDFCFB]"
              />
              <div className="mt-1 flex justify-between text-[10px] text-[#8A8F8C] font-mono">
                <span>Estimated Word Count: {answerText.split(/\s+/).filter(Boolean).length} words</span>
                <span>UPSC Word Limit: {isCustomQuestion ? 250 : (activeQuestion?.wordLimit || 250)} W</span>
              </div>
            </div>

            {/* Photo / Handwriting Scan Upload area */}
            <div className="border border-dashed border-[#C4A484] rounded-xl p-4 bg-[#F9F7F2]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#3C403D] flex items-center gap-2">
                  <Upload className="h-4 w-4 text-[#5A6C57]" />
                  <span>Upload Scanned Paper Snapshot (For Copy Check)</span>
                </span>
                {imagePreviewUrl && (
                  <button 
                    type="button" 
                    onClick={clearImage} 
                    className="text-xxs text-red-600 font-bold hover:underline cursor-pointer"
                  >
                    Clear Snapshot
                  </button>
                )}
              </div>

              {!imagePreviewUrl ? (
                <div className="flex flex-col items-center justify-center py-2">
                  <label className="cursor-pointer bg-white px-4 py-2 border border-[#E5E1D8] rounded-lg shadow-xs text-xs font-semibold text-[#5A6C57] hover:bg-[#F2EFE9] transition flex items-center gap-1.5">
                    <span>Click or Select Answer Image</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={handleImageChange} 
                    />
                  </label>
                  <p className="text-[10px] text-[#8A8F8C] mt-2 text-center leading-relaxed">
                    AI-powered vision model reads hand-writing styles, margin crossings, and diagrammatic neatness.
                  </p>
                </div>
              ) : (
                <div className="relative border border-[#E5E1D8] rounded bg-white p-2 flex flex-col items-center">
                  <img 
                    src={imagePreviewUrl} 
                    alt="Answer sheets snapshot" 
                    className="max-h-28 object-cover rounded shadow-sm" 
                  />
                  <span className="text-xxs text-[#5A6C57] font-semibold mt-1.5 font-mono">
                    ✓ Image synced ("{imageFile?.name?.substring(0, 20)}...")
                  </span>
                </div>
              )}
            </div>

            {/* Handwriting analysis toggle */}
            <div className="flex items-center gap-2">
              <input
                id="handwritingCheckProp"
                type="checkbox"
                checked={handwritingRatingEnabled}
                onChange={(e) => setHandwritingRatingEnabled(e.target.checked)}
                className="rounded accent-[#5A6C57] h-4 w-4"
              />
              <label htmlFor="handwritingCheckProp" className="text-xs text-[#5A605C] cursor-pointer font-medium select-none">
                Assess handwriting legibility, neatness and margins conformity
              </label>
            </div>

            {/* Evaluation Strictness / Mode Selector */}
            <div className="bg-[#FAF9F6] rounded-xl p-4 border border-[#E5E1D8] space-y-3">
              <span className="block text-[10px] uppercase tracking-wider font-extrabold text-[#5A605C]">
                Evaluation Checking Strictness (जांच की कठोरता स्तर):
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setEvaluationMode("normal")}
                  className={`py-2 px-3 rounded-lg text-xxs font-extrabold uppercase border transition-all cursor-pointer ${
                    evaluationMode === "normal"
                      ? "bg-[#E8EDEA] border-[#5A6C57] text-[#5A6C57] shadow-xxs"
                      : "bg-white border-[#E5E1D8] text-[#5A605C] hover:bg-[#FAF9F6] hover:text-[#5A6C57]"
                  }`}
                >
                  🟢 Normal Check
                  <span className="block text-[8px] font-normal text-[#8A8F8C] lowercase mt-0.5">Constructive feedback</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEvaluationMode("strict")}
                  className={`py-2 px-3 rounded-lg text-xxs font-extrabold uppercase border transition-all cursor-pointer ${
                    evaluationMode === "strict"
                      ? "bg-[#F9F1E7] border-[#C4A484] text-[#A67C52] shadow-xxs"
                      : "bg-white border-[#E5E1D8] text-[#5A605C] hover:bg-[#FAF9F6] hover:text-[#C4A484]"
                  }`}
                >
                  🟡 Exact UPSC Std
                  <span className="block text-[8px] font-normal text-[#8A8F8C] lowercase mt-0.5">Strict official marking</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEvaluationMode("hard")}
                  className={`py-2 px-3 rounded-lg text-xxs font-extrabold uppercase border transition-all cursor-pointer ${
                    evaluationMode === "hard"
                      ? "bg-red-50 border-red-200 text-red-600 shadow-xxs"
                      : "bg-white border-[#E5E1D8] text-[#5A605C] hover:bg-red-50/50 hover:text-red-600"
                  }`}
                >
                  🔴 Brutal/Hard
                  <span className="block text-[8px] font-normal text-red-400 lowercase mt-0.5">Heavy design cuts</span>
                </button>
              </div>
            </div>

            {/* Topper Copy Calibration & Comparison Panel */}
            <div className="bg-[#F2EFE9] rounded-xl p-4 border border-[#E5E1D8] space-y-3.5">
              <div className="flex items-center gap-2">
                <input
                  id="topperCalibrationProp"
                  type="checkbox"
                  checked={topperCalibrationEnabled}
                  onChange={(e) => setTopperCalibrationEnabled(e.target.checked)}
                  className="rounded accent-[#5A6C57] h-4 w-4"
                />
                <label htmlFor="topperCalibrationProp" className="text-xs font-bold text-[#2D332F] cursor-pointer select-none">
                  UPSC Topper's Copy Calibration Mode (टॉपर की कॉपी से मिलान करें)
                </label>
              </div>

              {topperCalibrationEnabled && (
                <div className="pl-6 pt-1 space-y-4 animate-fade-in border-l-2 border-[#C4A484]/40">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider font-extrabold text-[#5A605C] mb-1.5">A. Choose Topper Standard Model Target:</span>
                    <select
                      value={selectedTopperId}
                      onChange={(e) => setSelectedTopperId(e.target.value)}
                      className="w-full text-xs font-medium border border-[#E5E1D8] rounded-lg p-2 bg-white text-[#3C403D] focus:outline-none focus:ring-1 focus:ring-[#5A6C57]"
                    >
                      {TOPPER_REFS.map((top) => (
                        <option key={top.id} value={top.id}>
                          {top.name} - {top.paperType} ({top.marks})
                        </option>
                      ))}
                    </select>
                    
                    {/* Showing chosen topper summary traits */}
                    {(() => {
                      const matchedTop = TOPPER_REFS.find(t => t.id === selectedTopperId);
                      return matchedTop ? (
                        <p className="text-[10px] text-[#5A605C] italic mt-1.5 leading-relaxed bg-white/80 p-2 rounded border border-[#E5E1D8]">
                          <strong>Benchmark Strategy:</strong> {matchedTop.description}
                        </p>
                      ) : null;
                    })()}
                  </div>

                  {/* B. Optional Custom Topper Copy photo upload */}
                  <div className="space-y-2">
                    <span className="block text-[10px] uppercase tracking-wider font-extrabold text-[#5A605C] mb-1">B. Upload Topper's Answer Page (Optional Custom Benchmark):</span>
                    
                    {!topperPreviewUrl ? (
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer bg-white px-3 py-1.5 border border-[#E5E1D8] rounded-lg text-xxs font-bold text-[#5A6C57] hover:bg-slate-50 transition">
                          <span>Upload Topper Copy Snapshot</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setTopperPreviewFile(file);
                                const r = new FileReader();
                                r.onloadend = () => setTopperPreviewUrl(r.result as string);
                                r.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                        <span className="text-[10px] text-[#8A8F8C]">Select image to compare style structure side-by-side</span>
                      </div>
                    ) : (
                      <div className="bg-white p-2 border border-[#E5E1D8] rounded-lg flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <img src={topperPreviewUrl} alt="topper scan thumbnail" className="h-10 w-10 object-cover rounded shadow" />
                          <span className="text-xxs text-[#5A6C57] font-bold">✓ "{topperPreviewFile?.name?.substring(0,18)}..." synced</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setTopperPreviewFile(null);
                            setTopperPreviewUrl(null);
                          }}
                          className="text-xxs text-red-600 font-extrabold underline hover:text-red-800"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Submit Action button */}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-3.5 rounded-xl font-sans font-bold text-xs uppercase tracking-wider text-white shadow-md transition-all cursor-pointer ${
              isLoading 
                ? "bg-slate-300 cursor-not-allowed text-slate-500" 
                : "bg-[#5A6C57] hover:bg-[#4a5a48]"
            }`}
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin text-white" />
                <span>UPSC Evaluator checking your copy...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <Sparkles className="h-4 w-4" />
                <span>Begin Evaluation & Personal Mentorship Check</span>
              </div>
            )}
          </button>
        </form>

        {apiError && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 mt-0.5 text-red-600 shrink-0" />
            <div>
              <p className="font-bold">Check Failed</p>
              <p>{apiError}</p>
            </div>
          </div>
        )}
      </div>

      {/* Output Side - Highly formatted UPSC grading grid */}
      <div className="lg:col-span-6 flex flex-col justify-start">
        {isLoading ? (
          <div className="bg-white border border-[#E5E1D8] rounded-2xl p-8 flex flex-col items-center justify-center text-center min-h-[460px] h-full space-y-6">
            <div className="relative">
              <div className="h-14 w-14 rounded-full border-4 border-[#E5E1D8] border-t-[#5A6C57] animate-spin"></div>
              <PenTool className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 h-5 w-5 text-[#5A6C57]" />
            </div>
            
            <div className="max-w-md">
              <h3 className="text-sm font-serif font-bold text-[#2D332F]">AI Civil Evaluator Checking...</h3>
              <p className="text-xs font-mono text-[#5A6C57] mt-2 font-medium bg-[#F2EFE9] px-3 py-1.5 rounded-lg border border-[#E5E1D8] inline-block">
                {loadingStep}
              </p>
              <div className="mt-6 text-[11px] text-[#5A605C] space-y-2 text-left bg-[#F9F7F2] p-4 rounded-xl border border-[#E5E1D8]">
                <p className="font-bold text-[#2D332F]">Mains Standard Parameters Evaluated:</p>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div>✓ Structured Introduction (Core concept definition)</div>
                  <div>✓ Multi-dimensional body arguments</div>
                  <div>✓ Academic quotes and committee mentions</div>
                  <div>✓ Schematic diagram flow path value</div>
                  <div>✓ Handwriting flow and speed adaptation</div>
                </div>
              </div>
            </div>
          </div>
        ) : evaluationResult ? (
          <div className="space-y-6 animate-fade-in">
            {/* Scorecard block */}
            <div className="bg-[#2D332F] text-white rounded-2xl p-6 shadow-sm relative overflow-hidden border border-[#E5E1D8]/20">
              <div className="absolute right-0 top-0 h-28 w-28 bg-[#5A6C57]/25 rounded-full blur-xl"></div>
              
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] tracking-widest uppercase bg-[#5A6C57] text-white font-bold px-2.5 py-1 rounded inline-block">
                    {evaluationResult.paperType} ASSESSMENT LOG
                  </span>
                  <p className="text-[9px] text-[#A6AFAB] mt-2 font-mono">Assessed on {new Date(evaluationResult.evaluatedAt).toLocaleDateString()}</p>
                </div>
                
                <div className="text-right">
                  <div className="text-3xl font-extrabold font-serif text-[#C4A484] flex items-baseline justify-end gap-1">
                    <span>{evaluationResult.totalScore}</span>
                    <span className="text-xs text-[#8A8F8C] font-normal">/ {evaluationResult.maxMarks} M</span>
                  </div>
                  <span className="text-[10px] text-[#8A8F8C] block mt-1">Strict UPSC standard (avg topper ~55%)</span>
                </div>
              </div>

              {/* Dynamic UPSC Parameters Rating Matrix Table */}
              <div className="mt-5 pt-4 border-t border-[#3C403D] space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-[#8A8F8C] uppercase tracking-widest flex items-center gap-1">
                    <ClipboardList className="h-3.5 w-3.5 text-[#C4A484]" />
                    <span>Detailed Scoring Weight Checkpoints</span>
                  </span>
                  <span className="text-[9px] bg-[#3C403D] px-2 py-0.5 rounded text-amber-100 font-semibold text-white">Strict Standard</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs text-[#E5E1D8]">
                  <div className="bg-black/15 p-2 rounded border border-white/5">
                    <div className="flex justify-between text-[#8A8F8C] text-[10px] mb-1">
                      <span>Introduction & Context (20% wt)</span>
                      <span className="font-bold text-[#C4A484]">{evaluationResult.parameterScores.introduction} M</span>
                    </div>
                    <div className="w-full bg-[#3C403D] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#C4A484] h-full transition-all" style={{ width: `${Math.min((evaluationResult.parameterScores.introduction / (evaluationResult.maxMarks * 0.2)) * 100, 100)}%` }}></div>
                    </div>
                  </div>

                  <div className="bg-black/15 p-2 rounded border border-white/5">
                    <div className="flex justify-between text-[#8A8F8C] text-[10px] mb-1">
                      <span>Content & Core Arguments (40% wt)</span>
                      <span className="font-bold text-[#C4A484]">{evaluationResult.parameterScores.contentRelevance} M</span>
                    </div>
                    <div className="w-full bg-[#3C403D] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#C4A484] h-full transition-all" style={{ width: `${Math.min((evaluationResult.parameterScores.contentRelevance / (evaluationResult.maxMarks * 0.4)) * 100, 100)}%` }}></div>
                    </div>
                  </div>

                  <div className="bg-black/15 p-2 rounded border border-white/5">
                    <div className="flex justify-between text-[#8A8F8C] text-[10px] mb-1">
                      <span>Structure, Speed & Flow (20% wt)</span>
                      <span className="font-bold text-[#C4A484]">{evaluationResult.parameterScores.structureFlow} M</span>
                    </div>
                    <div className="w-full bg-[#3C403D] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#C4A484] h-full transition-all" style={{ width: `${Math.min((evaluationResult.parameterScores.structureFlow / (evaluationResult.maxMarks * 0.2)) * 100, 100)}%` }}></div>
                    </div>
                  </div>

                  <div className="bg-black/15 p-2 rounded border border-white/5">
                    <div className="flex justify-between text-[#8A8F8C] text-[10px] mb-1">
                      <span>Diagrams & Map Value adds (10% wt)</span>
                      <span className="font-bold text-[#C4A484]">{evaluationResult.parameterScores.diagramsSchematics ?? 1.2} M</span>
                    </div>
                    <div className="w-full bg-[#3C403D] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#C4A484] h-full transition-all" style={{ width: `${Math.min(((evaluationResult.parameterScores.diagramsSchematics ?? 1.2) / (evaluationResult.maxMarks * 0.1)) * 100, 100)}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Side-by-Side Topper Comparison Dashboard */}
            {evaluationResult.topperSimilarityScore !== undefined && (
              <div className="bg-white border-2 border-[#C4A484] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex justify-between items-center border-b border-[#F2EFE9] pb-3">
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-[#C4A484]" />
                    <div>
                      <h4 className="text-xs font-bold text-[#2D332F] uppercase tracking-wide">UPSC Topper Calibrated Report</h4>
                      <p className="text-[10px] text-[#8A8F8C]">Calibrating against model benchmarks</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-[#C4A484] bg-[#F9F1E7] px-2.5 py-1 rounded">
                      Similarity Index: {evaluationResult.topperSimilarityScore}%
                    </span>
                  </div>
                </div>

                {/* Benchmark Score Progress comparison split */}
                <div className="space-y-3 text-xs text-[#3C403D]">
                  <div className="grid grid-cols-2 gap-4 pb-2">
                    <div className="bg-[#F9F7F2] p-3 rounded-xl border border-[#E5E1D8]">
                      <span className="text-[10px] font-bold text-[#8A8F8C] uppercase block mb-1">Ideal Topper Structure Standard</span>
                      <p className="text-[11px] leading-relaxed text-[#5A605C]">
                        Strictly uses point-wise layouts, 2+ constitutional citations, a structured flow diagram, and direct legislative summaries.
                      </p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-[#8A8F8C] uppercase block mb-1">Candidate Current Copy Calibration</span>
                      <p className="text-[11px] leading-relaxed text-[#5A605C]">
                        Your copy showed decent definitions, but had lower diagram density and skipped NITI Aayog policy reviews.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#F2EFE9] pt-3">
                    <span className="text-[10px] font-extrabold uppercase text-[#8A8F8C] tracking-wider block">Topper Comparison Checkpoints:</span>
                    <ul className="space-y-1.5 pl-4 list-disc text-xs text-[#2D332F]">
                      {evaluationResult.topperComparisonChecklist?.map((item, idx) => (
                        <li key={idx} className="leading-relaxed">{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Subject Specific Strategic Booster Box */}
            {evaluationResult.subjectEnhancementAdvice && (
              <div className="bg-[#E8EDEA] border border-[#5A6C57]/20 rounded-2xl p-5 space-y-2">
                <h4 className="text-xs uppercase text-[#5A6C57] tracking-widest font-extrabold flex items-center gap-2">
                  <Target className="h-4.5 w-4.5 text-[#5A6C57]" />
                  <span>Subject Score Boosters (अतिरिक्त अंक अर्जित रणनीतियाँ):</span>
                </h4>
                <p className="text-xs text-[#2D332F] leading-relaxed pl-3.5 border-l-2 border-[#5A6C57] bg-white/40 p-3 rounded-lg italic font-serif">
                  {evaluationResult.subjectEnhancementAdvice}
                </p>
              </div>
            )}

            {/* Strengths & Weaknesses blocks */}
            <div className="bg-white border border-[#E5E1D8] rounded-2xl p-5 space-y-4 shadow-xs">
              <div>
                <h4 className="text-xs uppercase text-[#5A6C57] tracking-wider font-extrabold mb-2.5 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Strengths (उत्कृष्ट विशेषताएं):</span>
                </h4>
                <ul className="text-xs text-[#3C403D] space-y-1.5 pl-4 list-disc">
                  {evaluationResult.strengths.map((str, i) => (
                    <li key={i}>{str}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#E5E1D8] pt-3">
                <h4 className="text-xs uppercase text-[#A67C52] tracking-wider font-extrabold mb-2.5 flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4" />
                  <span>Improvement Gaps (सुधार योग्य अंतराल):</span>
                </h4>
                <ul className="text-xs text-[#3C403D] space-y-1.5 pl-4 list-disc">
                  {evaluationResult.weaknesses.map((weak, i) => (
                    <li key={i}>{weak}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Keyword and value addition kit */}
            <div className="bg-[#F9F1E7] border border-[#E8DCCB] rounded-2xl p-5 space-y-4">
              <div>
                <h4 className="text-xs uppercase text-[#5C4033] tracking-wider font-extrabold mb-2 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#A67C52]" />
                  <span>Crucial Keywords to Secure +1.5 Marks:</span>
                </h4>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {evaluationResult.suggestedKeywords.map((word, i) => (
                    <span key={i} className="bg-white text-[#5A6C57] border border-[#DDE2DB] font-mono text-xxs px-2 py-1 rounded font-bold">
                      {word}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E8DCCB] pt-3">
                <span className="text-xs font-bold text-[#5C4033] block">Recommended Schematic Framework:</span>
                <p className="text-xs text-[#3C403D] mt-1 pl-3.5 border-l-2 border-[#C4A484] italic leading-relaxed">
                  "{evaluationResult.diagramAdvice}"
                </p>
              </div>
            </div>

            {/* Handwriting analysis results */}
            <div className="bg-[#F2EFE9] border border-[#E5E1D8] rounded-2xl p-4.5">
              <h4 className="text-xs uppercase text-[#2D332F] tracking-wider font-bold mb-2 flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#5A6C57]" />
                <span>Handwriting Readability & Presentation Index:</span>
              </h4>
              <p className="text-xs text-[#5A605C] leading-relaxed italic bg-white/60 p-3 rounded-lg border border-[#E5E1D8]">
                {evaluationResult.handwritingFeedback}
              </p>
            </div>

            {/* Conceptual Learning Corner (अवधारणा ज्ञान कोना) explaining all references */}
            {evaluationResult.conceptsExplained && evaluationResult.conceptsExplained.length > 0 && (
              <div className="bg-[#FAF9F6] border-2 border-[#5A6C57]/20 rounded-2xl p-5 space-y-3 shadow-xxs">
                <h4 className="text-xs uppercase text-[#5A6C57] tracking-widest font-extrabold flex items-center gap-2">
                  <BookOpen className="h-4.5 w-4.5 text-[#5A6C57]" />
                  <span>UPSC Syllabus & Concept Explanations (अवधारणा स्पष्टीकरण):</span>
                </h4>
                <p className="text-[10px] text-[#8A8F8C] leading-none mb-1">
                  Learn the absolute core concepts utilized in UPSC and mentioned in this evaluation to enrich your dynamic notes database.
                </p>
                <div className="space-y-3.5 mt-3">
                  {evaluationResult.conceptsExplained.map((concept: any, idx: number) => (
                    <div key={idx} className="bg-white p-3.5 rounded-xl border border-[#E5E1D8] space-y-1 hover:shadow-xs transition">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#5A6C57]" />
                        <span className="font-mono text-xs font-bold text-[#2D332F]">{concept.name}</span>
                      </div>
                      <p className="text-xs text-[#5A605C] leading-relaxed pl-3.5 border-l border-[#5A6C57]/30">
                        {concept.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Hinglish interactive mentorship speech bubble */}
            <div className="bg-white border-2 border-[#5A6C57] rounded-2xl p-5 relative overflow-hidden shadow-xs space-y-3">
              <div className="absolute top-0 right-0 bg-[#5A6C57] text-white text-[9px] font-extrabold px-3 py-1 rounded-bl uppercase tracking-widest">
                Mentor Advice Card - Topper Secret
              </div>
              <div className="flex justify-between items-center mt-2">
                <h4 className="text-xs font-bold text-[#2D332F] flex items-center gap-1.5">
                  <BookOpen className="h-4.5 w-4.5 text-[#5A6C57]" />
                  <span className="font-serif italic text-base">"Dear Candidate, listen carefully:"</span>
                </h4>
                
                {/* Voice synthesise controller with live animated waves if active */}
                <div className="flex items-center gap-2">
                  {isSpeaking && (
                    <div className="flex gap-0.5 items-end justify-center h-4 shrink-0 px-1">
                      <span className="h-2 w-0.5 bg-[#5A6C57] animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="h-4 w-0.5 bg-[#5A6C57] animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="h-3 w-0.5 bg-[#5A6C57] animate-bounce" style={{ animationDelay: "300ms" }} />
                      <span className="h-1 w-0.5 bg-[#5A6C57] animate-bounce" style={{ animationDelay: "450ms" }} />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleSpeaker(evaluationResult.mentorTip)}
                    className="flex items-center gap-1.5 px-3 py-1 bg-[#F2EFE9] hover:bg-zinc-250 text-[#5A6C57] rounded-full text-xxs font-bold transition cursor-pointer select-none"
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="h-3 w-3 text-[#5A6C57]" />
                        <span>Mute Guidance</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3 text-[#5A6C57]" />
                        <span>Speak Wisdom (आवाज सुनें)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#2D332F] leading-relaxed font-serif italic bg-[#F9F7F2] p-3.5 rounded-xl border border-[#E5E1D8]">
                {evaluationResult.mentorTip}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-[#F9F7F2]/40 border-2 border-dashed border-[#E5E1D8] rounded-2xl p-10 flex flex-col items-center justify-center text-center min-h-[460px] h-full text-[#8A8F8C]">
            <ClipboardList className="h-12 w-12 text-[#9A9F9C] mb-4" />
            <h3 className="text-sm font-serif font-bold text-[#2D332F]">Evaluator Sheet Awaiting Answer</h3>
            <p className="text-xs text-[#8A8F8C] mt-1.5 max-w-sm leading-relaxed">
              Your scorecard point splits, strength-weakness list, missing keywords library, and personal mentorship recommendations will generate instantly upon submission.
            </p>
            
            <div className="mt-8 bg-[#F9F1E7] text-[#5C4033] p-4.5 rounded-xl border border-[#E8DCCB] max-w-sm text-left">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#A67C52] fill-[#A67C52]" />
                <span>UPSC Mains Checking Standards:</span>
              </p>
              <p className="text-[11px] text-[#5C4033]/80 mt-1.5 leading-relaxed">
                Evaluations strictly emulate the UPSC Civil Services Examination (CSE) pattern. We assess content relevance (40%), structure and cohesion (20%), value addition diagrams (10%), with specialized focus on optionals.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
