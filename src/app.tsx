import React, { useState, useEffect } from "react";
import { 
  BookOpen, Calendar, Award, User, Clock, FileCheck, CheckCircle2, 
  HelpCircle, Sparkles, BookMarked, Layers, BarChart3, TrendingUp, 
  ChevronRight, ArrowUpRight, MessageSquare, AlertCircle, Video, PlusCircle, Check,
  Lock, Mail, LogIn, LogOut
} from "lucide-react";
import { Question, EvaluationResult, StudyResource, MentorSession } from "./types";
import EvaluatorCanvas from "./components/EvaluatorCanvas";

export default function App() {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"dashboard" | "evaluate" | "mentorship" | "resources">("dashboard");
  
  // Data State
  const [questions, setQuestions] = useState<Question[]>([]);
  const [resources, setResources] = useState<StudyResource[]>([]);
  const [mentorsList, setMentorsList] = useState<any[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  
  // Interactive UI States
  const [selectedOptional, setSelectedOptional] = useState<string>("PSIR");
  const [userEvaluations, setUserEvaluations] = useState<EvaluationResult[]>([]);
  const [customDoubts, setCustomDoubts] = useState<string[]>([]);
  const [newDoubtInput, setNewDoubtInput] = useState<string>("");
  const [mentorshipBookingSuccess, setMentorshipBookingSuccess] = useState<string | null>(null);
  const [bookedMentors, setBookedMentors] = useState<string[]>([]);
  
  // Quick status counters for progress tracking
  const [totalSubmittedCount, setTotalSubmittedCount] = useState<number>(3);
  const [averageScoreTracker, setAverageScoreTracker] = useState<number>(7.4);

  // Fetch initial curated datasets on mount
  useEffect(() => {
    async function initPlatformData() {
      try {
        const [quesResponse, resResponse, mentorResponse] = await Promise.all([
          fetch("/api/questions"),
          fetch("/api/resources"),
          fetch("/api/mentors")
        ]);

        if (quesResponse.ok) {
          const quesData = await quesResponse.json();
          setQuestions(quesData);
        }
        
        if (resResponse.ok) {
          const resData = await resResponse.json();
          setResources(resData);
        }

        if (mentorResponse.ok) {
          const mentorData = await mentorResponse.json();
          setMentorsList(mentorData.mentors || []);
          setLiveSessions(mentorData.liveSessions || []);
        }
      } catch (err) {
        console.error("Failed to fetch initial datasets:", err);
      }
    }
    initPlatformData();
  }, []);

  // Handler for adding evaluations dynamically
  const handleAddNewEvaluation = (result: EvaluationResult) => {
    setUserEvaluations(prev => [result, ...prev]);
    setTotalSubmittedCount(prev => prev + 1);
    
    // Smoothly update average scorecard calculation
    if (result.totalScore) {
      setAverageScoreTracker(prev => {
        const totalNow = userEvaluations.length + 1;
        const sumNow = userEvaluations.reduce((acc, current) => acc + current.totalScore, 0) + result.totalScore;
        return Math.round((sumNow / totalNow) * 10) / 10;
      });
    }
    
    // Jump to dashboard view automatically or keep user posted
    setIsToastActive(true);
    setTimeout(() => setIsToastActive(false), 4500);
  };

  const [isToastActive, setIsToastActive] = useState(false);

  // Doubt submission handler
  const handlePostDoubt = (e: React.FormEvent) => {
    e.preventDefault();
    if (newDoubtInput.trim()) {
      setCustomDoubts(prev => [newDoubtInput.trim(), ...prev]);
      setNewDoubtInput("");
    }
  };

  // 1-on-1 Mentor session booking toggle
  const handleBookSession = (mentorId: string, mentorName: string) => {
    if (bookedMentors.includes(mentorId)) {
      setBookedMentors(prev => prev.filter(id => id !== mentorId));
      setMentorshipBookingSuccess(null);
    } else {
      setBookedMentors(prev => [...prev, mentorId]);
      setMentorshipBookingSuccess(`Successfully booked mentorship appointment with ${mentorName}. Join instructions have been emailed!`);
      setTimeout(() => setMentorshipBookingSuccess(null), 5000);
    }
  };

  // Interactive AI Mentor Chat states
  const [chatMessages, setChatMessages] = useState<any[]>([
    { 
      role: "assistant", 
      content: "नमस्ते JNV! मैं JNV (Retired IAS) आपका स्वागत करता हूँ। यहाँ आप UPSC Static syllabus, Optional strategies, answer writing improvement या general doubts के बारे में खुलकर बातचीत कर सकते हैं। मैंने आपके पिछले evaluations का record भी देखा है।" 
    }
  ]);
  const [currentChatInput, setCurrentChatInput] = useState<string>("");
  const [isChatSending, setIsChatSending] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [userEmail, setUserEmail] = useState<string | null>(() => localStorage.getItem("upsc_aspirant_email") || null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [tempEmailInput, setTempEmailInput] = useState<string>("");
  const [tempPasswordInput, setTempPasswordInput] = useState<string>("");
  const [loginFeedback, setLoginFeedback] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempEmailInput.trim()) return;
    setIsAuthLoading(true);
    setLoginFeedback(null);
    setTimeout(() => {
      localStorage.setItem("upsc_aspirant_email", tempEmailInput.trim());
      setUserEmail(tempEmailInput.trim());
      setIsAuthLoading(false);
      setLoginFeedback("✓ Successfully signed in! Your evaluations are linked to this email.");
      setTimeout(() => {
        setIsLoginModalOpen(false);
        setLoginFeedback(null);
        setTempEmailInput("");
        setTempPasswordInput("");
      }, 1550);
    }, 1200);
  };

  const handleLogout = () => {
    localStorage.removeItem("upsc_aspirant_email");
    setUserEmail(null);
    setIsLoginModalOpen(false);
  };

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentChatInput.trim() || isChatSending) return;

    const userMsgText = currentChatInput.trim();
    setCurrentChatInput("");
    setChatError(null);

    const updatedMsgs = [...chatMessages, { role: "user", content: userMsgText }];
    setChatMessages(updatedMsgs);
    setIsChatSending(true);

    try {
      const response = await fetch("/api/mentor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMsgs,
          evaluations: userEvaluations
        })
      });

      if (!response.ok) {
        throw new Error("Failed to consult the AI Mentor terminal. Please try again.");
      }

      const data = await response.json();
      if (data.reply) {
        setChatMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
      } else {
        throw new Error("Empty reply returned.");
      }
    } catch (err: any) {
      setChatError(err?.message || "Something went wrong. Let's try again.");
    } finally {
      setIsChatSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F7F2] font-sans text-[#3C403D] flex flex-col antialiased">
      
      {/* Toast Notification for new evaluation */}
      {isToastActive && (
        <div className="fixed top-5 right-5 z-50 bg-[#2D332F] text-white py-3 px-5 rounded-xl shadow-lg border border-[#5A6C57] text-xs flex items-center gap-2 animate-bounce">
          <Sparkles className="h-4 w-4 text-[#C4A484]" />
          <span>New Copy Checked! Your scorecard has been updated under Recent Evaluations!</span>
        </div>
      )}

      {/* 1. Header Navigation block following Natural Tones */}
      <header className="h-16 bg-white border-b border-[#E5E1D8] px-4 sm:px-8 flex items-center justify-between sticky top-0 z-45">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#5A6C57] rounded-xl flex items-center justify-center text-white font-serif font-bold text-lg shadow-sm">
            J
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-serif font-bold text-[#2D332F] leading-tight">JNV</span>
            <span className="text-[9px] text-[#8A8F8C] uppercase tracking-widest font-mono">Evaluation & Personal Guidance</span>
          </div>
        </div>

        {/* Desktop Navbar Tabs */}
        <nav className="hidden md:flex gap-8 text-xs font-semibold tracking-wider uppercase text-[#5A605C] items-center">
          <button 
            onClick={() => setActiveTab("dashboard")} 
            className={`py-5 transition-all cursor-pointer ${activeTab === "dashboard" ? "text-[#5A6C57] border-b-2 border-[#5A6C57]" : "hover:text-[#2D332F]"}`}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setActiveTab("evaluate")} 
            className={`py-5 transition-all cursor-pointer ${activeTab === "evaluate" ? "text-[#5A6C57] border-b-2 border-[#5A6C57]" : "hover:text-[#2D332F]"}`}
          >
            Mains Answer Writing Check
          </button>
          <button 
            onClick={() => setActiveTab("mentorship")} 
            className={`py-5 transition-all cursor-pointer ${activeTab === "mentorship" ? "text-[#5A6C57] border-b-2 border-[#5A6C57]" : "hover:text-[#2D332F]"}`}
          >
            Mentorship & Doubt Desk
          </button>
          <button 
            onClick={() => setActiveTab("resources")} 
            className={`py-5 transition-all cursor-pointer ${activeTab === "resources" ? "text-[#5A6C57] border-b-2 border-[#5A6C57]" : "hover:text-[#2D332F]"}`}
          >
            Syllabus & Standard Booklists
          </button>
        </nav>

        {/* User profile capsule card */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-[#2D332F]">JNV</p>
            {userEmail ? (
              <p className="text-[10px] text-[#5A6C57] font-mono font-bold max-w-[140px] truncate" title={userEmail}>
                {userEmail}
              </p>
            ) : (
              <button 
                onClick={() => setIsLoginModalOpen(true)}
                className="text-[10px] text-[#A67C52] hover:text-[#5A6C57] font-bold underline cursor-pointer block leading-none"
              >
                Sign In with Email
              </button>
            )}
          </div>
          {userEmail ? (
            <button 
              onClick={() => setIsLoginModalOpen(true)}
              title="Click to view details or Sign Out"
              className="w-9 h-9 rounded-full bg-[#E5E1D8] border-2 border-[#5A6C57] flex items-center justify-center font-bold text-xs text-[#5A6C57] hover:bg-[#DDE2DB] transition cursor-pointer shadow-xs"
            >
              JNV
            </button>
          ) : (
            <button 
              onClick={() => setIsLoginModalOpen(true)}
              title="Click to Sign In"
              className="w-9 h-9 rounded-full bg-[#DDE2DB] border-2 border-white hover:border-[#5A6C57] flex items-center justify-center font-bold text-xs text-[#5A6C57] transition cursor-pointer shadow-xs"
            >
              JNV
            </button>
          )}
        </div>
      </header>

      {/* Mobile Sticky Subbar for small screens */}
      <div className="md:hidden flex bg-[#F2EFE9] border-b border-[#E5E1D8] text-center text-[10px] font-bold tracking-wider uppercase justify-around sticky top-16 z-40">
        <button onClick={() => setActiveTab("dashboard")} className={`py-3 w-full ${activeTab === "dashboard" ? "bg-[#5A6C57] text-white" : "text-[#5A605C]"}`}>Dashboard</button>
        <button onClick={() => setActiveTab("evaluate")} className={`py-3 w-full ${activeTab === "evaluate" ? "bg-[#5A6C57] text-white" : "text-[#5A605C]"}`}>Mains Check</button>
        <button onClick={() => setActiveTab("mentorship")} className={`py-3 w-full ${activeTab === "mentorship" ? "bg-[#5A6C57] text-white" : "text-[#5A605C]"}`}>Mentors</button>
        <button onClick={() => setActiveTab("resources")} className={`py-3 w-full ${activeTab === "resources" ? "bg-[#5A6C57] text-white" : "text-[#5A605C]"}`}>Booklist</button>
      </div>

      {/* 2. Main content container split */}
      <div className="flex-1 flex flex-col lg:flex-row">
        
        {/* Left Informative Sidebar following Natural Warm Palette */}
        <aside className="w-full lg:w-64 bg-[#F2EFE9] border-b lg:border-b-0 lg:border-r border-[#E5E1D8] p-6 flex flex-col gap-6">
          
          {/* Preparation block */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#8A8F8C] font-extrabold mb-3">Civil Services Progress</p>
            <div className="space-y-2">
              <div className="bg-white p-3.5 rounded-xl border border-[#E5E1D8] flex items-center justify-between shadow-xxs">
                <span className="text-xs font-semibold text-[#2D332F]">GS Paper I to IV</span>
                <span className="text-[10px] bg-[#E8EDEA] px-2 py-0.5 rounded-full text-[#5A6C57] font-bold">Active</span>
              </div>
              
              <div className="bg-white p-3.5 rounded-xl border border-[#E5E1D8] flex flex-col gap-2 shadow-xxs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#2D332F]">Optional Sub: PSIR</span>
                  <span className="text-[10px] bg-amber-100 px-2 py-0.5 rounded-full text-amber-800 font-bold">Configure</span>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setSelectedOptional("PSIR")}
                    className={`text-[10px] px-2 py-0.5 rounded border transition ${selectedOptional === "PSIR" ? "bg-[#5A6C57] text-white border-[#5A6C57]" : "bg-slate-50 border-slate-200"}`}
                  >
                    PSIR
                  </button>
                  <button 
                    onClick={() => setSelectedOptional("History")}
                    className={`text-[10px] px-2 py-0.5 rounded border transition ${selectedOptional === "History" ? "bg-[#5A6C57] text-white border-[#5A6C57]" : "bg-slate-50 border-slate-200"}`}
                  >
                    History
                  </button>
                  <button 
                    onClick={() => setSelectedOptional("Geography")}
                    className={`text-[10px] px-2 py-0.5 rounded border transition ${selectedOptional === "Geography" ? "bg-[#5A6C57] text-white border-[#5A6C57]" : "bg-slate-50 border-slate-200"}`}
                  >
                    Geography
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Performance scorecard tracker widget */}
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#8A8F8C] font-extrabold mb-3">Weekly Progress Logs</p>
            <div className="bg-white p-4 rounded-xl border border-[#E5E1D8] shadow-xs space-y-3.5">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-[#5A605C]">Target Written Goal</span>
                <span className="text-xs font-bold text-[#2D332F]">{totalSubmittedCount} / 10 answers</span>
              </div>
              
              {/* Custom SVG progression line or bar tracker */}
              <div className="w-full bg-[#E5E1D8] h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-[#5A6C57] h-full transition-all duration-500" 
                  style={{ width: `${Math.min((totalSubmittedCount / 10) * 100, 100)}%` }}
                ></div>
              </div>

              <div className="flex items-center justify-between text-[10px] text-[#5A6C57] font-semibold pt-1 border-t border-[#F2EFE9]">
                <span>Weekly Average Marks</span>
                <span className="font-bold text-sm text-[#C4A484]">{averageScoreTracker} M</span>
              </div>
            </div>
          </div>

          {/* Quick static metrics regarding physical copy */}
          <div className="bg-[#F9F7F2] p-4 rounded-xl border border-[#E5E1D8] space-y-2">
            <span className="text-[10px] font-extrabold uppercase text-[#8A8F8C] block">Handwriting & Presentation Index</span>
            <div className="flex items-center gap-2">
              <div className="text-sky-800 bg-sky-50 rounded-full p-1.5 border border-sky-100 text-xs shrink-0 font-bold">
                 ✍️
              </div>
              <div>
                <p className="text-xs font-bold text-[#c4a484] tracking-wide">Score: 8.5 / 10</p>
                <p className="text-[10px] text-[#8A8F8C] leading-snug">Strong page margin compliance & consistent word spacing.</p>
              </div>
            </div>
          </div>

          {/* Dynamic 1-on-1 Mentor Guidance display bubble */}
          <div className="mt-auto">
            <div className="bg-[#5A6C57] p-5 rounded-2xl text-white shadow-md relative overflow-hidden">
              <div className="absolute right-0 bottom-0 text-white/5 font-bold font-serif text-5xl">UPSC</div>
              <p className="text-[10px] uppercase tracking-wider opacity-85 font-extrabold">Active Mains Counselor</p>
              <p className="font-serif italic text-xs mt-2 leading-relaxed">
                "Keep a consistent tone in your GS-2 answer. Point-wise arguments under Punchhi committee recommendations always pull an extra +1.5 Marks over generic notes."
              </p>
              <div className="mt-4 pt-3 border-t border-white/20 flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-white/20 text-xxs flex items-center justify-center font-bold">
                  JV
                </div>
                <div className="text-xxs">
                  <p className="font-semibold">JNV Expert (Ex-IAS)</p>
                  <p className="opacity-80">Mentor Coach</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveTab("mentorship")}
                className="w-full py-2 bg-white text-[#5A6C57] hover:bg-white/90 transition rounded-lg text-[10px] font-bold mt-4 uppercase tracking-wider cursor-pointer shadow-sm"
              >
                Inquire Doubt Desk
              </button>
            </div>
          </div>
        </aside>

        {/* 3. Primary Center Work Grid context changed on ActiveTab */}
        <main className="flex-1 p-4 sm:p-8 flex flex-col gap-8 overflow-y-auto">
          
          {/* Dashboard Tab Content */}
          {activeTab === "dashboard" && (
            <div className="space-y-8 animate-fade-in">
              {/* Introduction Greeting */}
              <div className="bg-[#F9F1E7] border border-[#E8DCCB] rounded-2xl p-6 relative overflow-hidden">
                <div className="relative z-10 max-w-2xl space-y-2">
                  <span className="text-[10px] text-[#A67C52] uppercase font-mono tracking-widest font-extrabold block">Civil Services Mains Strategy</span>
                  <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#5C4033]">
                    Transform Hindi & English Answer Writing to High UPSC Marks
                  </h1>
                  <p className="text-xs sm:text-sm text-[#3C403D]/90 leading-relaxed">
                    Welcome, JNV. Our AI Evaluator checks your written copy exactly on CSE marking guidelines. Submit your answers below, or read model optional booklist checklists to optimize your schedule.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button 
                      onClick={() => setActiveTab("evaluate")}
                      className="px-5 py-2.5 bg-[#5A6C57] text-white hover:bg-[#4a5a48] transition rounded-full text-xs font-semibold cursor-pointer shadow-sm flex items-center gap-1.5"
                    >
                      <Sparkles className="h-4.5 w-4.5" />
                      <span>Start Free Copy Check</span>
                    </button>
                    <a 
                      href="#evaluation-desk" 
                      onClick={() => setActiveTab("resources")}
                      className="px-5 py-2.5 bg-white border border-[#DDE2DB] text-[#5A6C57] hover:bg-[#F2EFE9] transition rounded-full text-xs font-semibold cursor-pointer"
                    >
                      Browse Recommended Books
                    </a>
                  </div>
                </div>
                <div className="absolute top-1/2 right-4 -translate-y-1/2 opacity-10 hidden lg:block select-none">
                  <Award className="h-32 w-32 text-[#5A6C57]" />
                </div>
              </div>

              {/* Highlighting 3 curated highlights panels - Mains Progress grids */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Panel 1: Fast evaluation launcher */}
                <div 
                  onClick={() => setActiveTab("evaluate")}
                  className="bg-white rounded-2xl border border-[#E5E1D8] p-5 cursor-pointer hover:border-[#5A6C57] transition-all group"
                >
                  <div className="w-10 h-10 bg-[#F2F4F2] rounded-xl flex items-center justify-center text-[#5A6C57] mb-3 group-hover:bg-[#5A6C57] group-hover:text-white transition">
                    <FileCheck className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-serif font-bold text-[#2D332F] flex items-center gap-1.5 group-hover:text-[#5A6C57] transition">
                    <span>Evaluator Desk</span>
                    <ArrowUpRight className="h-4 w-4 text-[#8A8F8C]" />
                  </h3>
                  <p className="text-xs text-[#8A8F8C] mt-2 leading-relaxed">
                    Directly type answers or upload handwritten sheets photographed via camera. Get point grades in 30 seconds.
                  </p>
                </div>

                {/* Panel 2: Live doubt status */}
                <div 
                  onClick={() => setActiveTab("mentorship")}
                  className="bg-white rounded-2xl border border-[#E5E1D8] p-5 cursor-pointer hover:border-[#5A6C57] transition-all group"
                >
                  <div className="w-10 h-10 bg-[#F9F1E7] rounded-xl flex items-center justify-center text-[#A67C52] mb-3 group-hover:bg-[#A67C52] group-hover:text-white transition">
                    <Video className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-serif font-bold text-[#2D332F] flex items-center gap-1.5 group-hover:text-[#A67C52] transition">
                    <span>Live Doubt Session</span>
                    <span className="bg-orange-100 text-orange-850 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase">Weekly</span>
                  </h3>
                  <p className="text-xs text-[#8A8F8C] mt-2 leading-relaxed">
                    Check upcoming video counseling schedules with retired IAS officers & previous UPSC model toppers.
                  </p>
                </div>

                {/* Panel 3: Standard study books */}
                <div 
                  onClick={() => setActiveTab("resources")}
                  className="bg-white rounded-2xl border border-[#E5E1D8] p-5 cursor-pointer hover:border-[#5A6C57] transition-all group"
                >
                  <div className="w-10 h-10 bg-[#E8EDEA] rounded-xl flex items-center justify-center text-[#5A6C57] mb-3 group-hover:bg-[#5A6C57] group-hover:text-white transition">
                    <BookMarked className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-serif font-bold text-[#2D332F] flex items-center gap-1.5 group-hover:text-[#5A6C57] transition">
                    <span>Preparation Booklist</span>
                    <span className="text-[9px] text-[#5A6C57] font-semibold font-mono">2026 Core</span>
                  </h3>
                  <p className="text-xs text-[#8A8F8C] mt-2 leading-relaxed">
                    Stop drowning in random PDF channels. Follow the curated standard syllabus and optional subject readings.
                  </p>
                </div>
              </div>

              {/* Live Workspace interactive blocks */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Main panel - Copy Checklist & Action Area */}
                <div className="lg:col-span-8 space-y-6">
                  <div className="bg-white rounded-2xl border border-[#E5E1D8] p-6 shadow-xxs">
                    <div className="flex justify-between items-center border-b border-[#F2EFE9] pb-4 mb-5">
                      <div>
                        <h2 className="text-base font-serif font-bold text-[#2D332F] flex items-center gap-1.5">
                          <Check className="h-4.5 w-4.5 text-[#5A6C57]" />
                          <span>Mains Copy Check (GS & Optionals)</span>
                        </h2>
                        <p className="text-xs text-[#8A8F8C] mt-0.5">Test, improve and get instant assessment feedback.</p>
                      </div>
                      <button 
                        onClick={() => setActiveTab("evaluate")}
                        className="text-xs text-[#5A6C57] font-bold underline cursor-pointer"
                      >
                        Launch Fullscreen Desk
                      </button>
                    </div>

                    {/* Compact embedded Evaluator launcher inside Dashboard */}
                    <EvaluatorCanvas 
                      questions={questions} 
                      onNewEvaluation={handleAddNewEvaluation} 
                    />
                  </div>

                  {/* List of custom candidate evaluations historical ledger */}
                  <div className="bg-white rounded-2xl border border-[#E5E1D8] p-6 shadow-xxs">
                    <h3 className="text-sm font-serif font-bold text-[#2D332F] mb-4 flex items-center gap-1.5">
                      <BarChart3 className="h-4.5 w-4.5 text-[#C4A484]" />
                      <span>Your Recent Evaluation History</span>
                    </h3>

                    <div className="space-y-3.5">
                      {userEvaluations.length > 0 ? (
                        userEvaluations.map((evalResult, i) => (
                          <div 
                            key={i} 
                            className="p-4 bg-[#F9F7F2] rounded-xl border border-[#E5E1D8] flex flex-col sm:flex-row justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="bg-[#5A6C57] text-white font-mono text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                                  {evalResult.paperType}
                                </span>
                                <span className="text-xs font-bold text-[#2D332F]">Mock Assessment #{userEvaluations.length - i}</span>
                              </div>
                              <p className="text-[11px] text-[#5A605C] italic font-serif">
                                "{evalResult.overallComments.substring(0, 100)}..."
                              </p>
                              <p className="text-[10px] text-[#8A8F8C] font-mono">Checked on {new Date(evalResult.evaluatedAt).toLocaleTimeString()}</p>
                            </div>

                            <div className="text-left sm:text-right shrink-0 my-auto">
                              <span className="text-lg font-bold font-serif text-[#C4A484] block">
                                {evalResult.totalScore} / {evalResult.maxMarks} M
                              </span>
                              <span className="text-[9px] bg-white border border-[#E5E1D8] px-2 py-0.5 rounded-full text-[#5A6C57] font-bold inline-block mt-1">
                                UPSC Format Standard Verified
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-xs text-[#8A8F8C] border border-dashed border-[#E5E1D8] rounded-xl bg-slate-50">
                          No historical logs in session. Complete your first copy evaluation above to generate a verified scorecard trail.
                        </div>
                      )}

                      {/* Hardcoded system evaluations for initial guidance */}
                      <div className="p-4 bg-white rounded-xl border border-[#E5E1D8] flex flex-col sm:flex-row justify-between gap-4 opacity-75">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="bg-[#5A6C57]/45 text-[#5A6C57] font-mono text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                              GS 3
                            </span>
                            <span className="text-xs font-bold text-[#2D332F]">PM-KUSUM Solar Agricultural Pump (Mock #1)</span>
                          </div>
                          <p className="text-[11px] text-[#5A605C] italic font-serif leading-relaxed">
                            "Excellent diagram outline showing KUSUM Component B flow layout. Focus more on DISCOM financial constraints."
                          </p>
                          <p className="text-[10px] text-[#8A8F8C] font-mono">Verified 2 days ago • Senior Evaluator JNV</p>
                        </div>
                        <div className="text-left sm:text-right shrink-0 my-auto">
                          <span className="text-lg font-semibold font-serif text-[#5A6C57] block">7.0 / 15 M</span>
                          <span className="text-[9px] bg-[#E8EDEA] px-2 py-0.5 rounded-full text-[#5A6C57] font-bold inline-block mt-0.5">Passed cutoff</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right side widgets: Live doubts + Study syllabus guides */}
                <div className="lg:col-span-4 space-y-6">
                  
                  {/* Interactive doubt clearing form section */}
                  <div className="bg-[#F9F1E7] border border-[#E8DCCB] rounded-2xl p-5 space-y-4">
                    <span className="text-[10px] font-extrabold uppercase text-[#A67C52] tracking-wider block">Live Doubt Submission Portal</span>
                    <h3 className="text-base font-serif font-bold text-[#5C4033] leading-squish">
                      Got stuck with Optional or Mains syllabus? ask right away!
                    </h3>
                    
                    <form onSubmit={handlePostDoubt} className="space-y-2">
                      <textarea
                        value={newDoubtInput}
                        onChange={(e) => setNewDoubtInput(e.target.value)}
                        placeholder="Write your specific doubt (e.g. PSIR western political thought readings list or GS-3 net zero targets)..."
                        className="w-full text-xs p-3.5 bg-white rounded-lg border border-[#E8DCCB] focus:outline-none focus:ring-1 focus:ring-[#5A6C57] text-[#3C403D]"
                        rows={3}
                        required
                      />
                      <button 
                        type="submit"
                        className="w-full py-2 bg-[#5C4033] hover:bg-[#432d23] text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                      >
                        <PlusCircle className="h-4 w-4" />
                        <span>Submit Doubt to Expert Board</span>
                      </button>
                    </form>

                    {customDoubts.length > 0 && (
                      <div className="pt-2.5 border-t border-[#E8DCCB] space-y-2">
                        <span className="text-[9px] font-bold text-[#A67C52] uppercase block">Submitted Doubts:</span>
                        {customDoubts.map((doubt, idx) => (
                          <div key={idx} className="bg-white/80 p-2.5 rounded border border-[#E8DCCB] text-[11px] text-[#2D332F] italic">
                            " {doubt} "
                            <span className="text-[8px] text-[#A67C52] block not-italic font-bold mt-1">Status: Pending Verification by Senior Mentor</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Curated quick list of core book strategies */}
                  <div className="bg-white rounded-2xl border border-[#E5E1D8] p-5 space-y-4">
                    <h4 className="text-xs font-extrabold uppercase text-[#8A8F8C] tracker-widest">Syllabus Guidance Kit</h4>
                    <div className="space-y-3.5">
                      <div className="p-3.5 bg-[#F9F7F2] rounded-xl border border-[#E5E1D8]">
                        <span className="text-xs font-bold text-[#5A6C57] block">1. Focus on Underlining:</span>
                        <p className="text-[11px] text-[#5A605C] mt-1 leading-relaxed">
                          Always underline key commissions (Sarkaria, Punchhi, 2nd ARC) and historical events (Gupta inscriptions, Alauddin market laws).
                        </p>
                      </div>

                      <div className="p-3.5 bg-[#F9F7F2] rounded-xl border border-[#E5E1D8]">
                        <span className="text-xs font-bold text-[#5A6C57] block">2. Optional Academic Citations:</span>
                        <p className="text-[11px] text-[#5A605C] mt-1 leading-relaxed">
                          In PSIR or Geography, always quote Western scholars (Gramsci, Plato, Davis) in body segments to secure extra points.
                        </p>
                      </div>

                      <div className="p-3.5 bg-[#F9F7F2] rounded-xl border border-[#E5E1D8]">
                        <span className="text-xs font-bold text-[#5A6C57] block">3. Structured Case Studies (GS-4):</span>
                        <p className="text-[11px] text-[#5A605C] mt-1 leading-relaxed">
                          Define actors, stakeholder ethical dilemmas, courses of actions first. Give dynamic real-life administrative examples.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Evaluate Tab Content (Dedicated Assessment Terminal) */}
          {activeTab === "evaluate" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-[#E5E1D8] pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <h1 className="text-2xl font-serif font-bold text-[#2D332F]">AI Civil Services Evaluation Desk</h1>
                  <p className="text-xs text-[#8A8F8C] mt-1">
                    Strict grading system aligned with the Union Public Service Commission of India standards. Paste answer texts or upload snapshots.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className="px-4 py-2 bg-white border border-[#E5E1D8] text-[#5A6C57] hover:bg-[#F2EFE9] transition rounded-lg text-xs font-semibold cursor-pointer"
                >
                  ← Return to Dashboard
                </button>
              </div>

              {/* Mounted child evaluation engine */}
              <EvaluatorCanvas 
                questions={questions} 
                onNewEvaluation={handleAddNewEvaluation} 
              />
            </div>
          )}

          {/* Mentorship & Slot Booking Tab Content */}
          {activeTab === "mentorship" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-[#E5E1D8] pb-4">
                <h1 className="text-2xl font-serif font-bold text-[#2D332F]">1-on-1 Mentorship & Personal Guidance Forum</h1>
                <p className="text-xs text-[#8A8F8C] mt-1">
                  Book slots with standard CSE toppers & retired administrative IAS officers. Ask preparation strategy plans directly.
                </p>
              </div>

              {/* Informative alert booking banner */}
              {mentorshipBookingSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-850 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <span className="text-lg">✓</span>
                  <span>{mentorshipBookingSuccess}</span>
                </div>
              )}

              {/* 24/7 UPSC AI Mentor Chatbot (retains evaluations context & previous dialogue history) */}
              <div id="ai-mentor-counsel-desk" className="bg-white border border-[#E5E1D8] rounded-2xl p-6 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#F2EFE9] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-[#5A6C57] flex items-center justify-center text-white font-bold text-center border-2 border-[#E5E1D8]">
                      <span className="font-serif">JN</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[#2D332F]">JNV Senior Advisor (Retired IAS)</h3>
                        <span className="text-[9px] bg-[#E8EDEA] text-[#5A6C57] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">AI Senior Advisor</span>
                      </div>
                      <p className="text-xxs text-[#8A8F8C] mt-0.5 leading-none">Senior Civil Services Evaluation Mentor & Board Member</p>
                    </div>
                  </div>
                  <div className="text-xxs text-[#8A8F8C] font-mono shrink-0 bg-[#F9F7F2] px-2.5 py-1 rounded-lg border border-[#E5E1D8]">
                    ● Context synced: {userEvaluations.length} evaluation{userEvaluations.length !== 1 ? 's' : ''} recorded
                  </div>
                </div>

                {/* Messages dialog box */}
                <div className="bg-[#FDFCFB] border border-[#E5E1D8] rounded-xl p-4 h-[300px] overflow-y-auto space-y-4">
                  {chatMessages.map((msg, idx) => (
                    <div 
                      key={idx} 
                      className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "ml-auto flex-row-reverse" : ""}`}
                    >
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 font-bold text-xs ${
                        msg.role === "user" 
                          ? "bg-[#C4A484] text-white" 
                          : "bg-[#5A6C57] text-white font-serif"
                      }`}>
                        {msg.role === "user" ? "Me" : "JN"}
                      </div>
                      <div className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                        msg.role === "user" 
                          ? "bg-[#F2EFE9] text-[#2D332F] rounded-tr-none border border-[#E5E1D8]" 
                          : "bg-[#E8EDEA] text-[#2D332F] rounded-tl-none border border-[#E5E1D8]"
                      }`}>
                        <p className="whitespace-pre-line">{msg.content}</p>
                      </div>
                    </div>
                  ))}
                  {isChatSending && (
                    <div className="flex gap-3 max-w-[85%]">
                      <div className="h-8 w-8 rounded-full bg-[#5A6C57] text-white font-serif flex items-center justify-center font-bold text-xs shrink-0 animate-pulse">
                        SD
                      </div>
                      <div className="bg-[#E8EDEA] text-[#8A8F8C] px-4 py-3 rounded-2xl rounded-tl-none border border-[#E5E1D8] text-xs flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#5A6C57] animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="h-2 w-2 rounded-full bg-[#5A6C57] animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="h-2 w-2 rounded-full bg-[#5A6C57] animate-bounce" style={{ animationDelay: '300ms' }} />
                        <span className="italic pl-1">Thinking under CSE rules...</span>
                      </div>
                    </div>
                  )}
                  {chatError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xxs font-semibold text-red-800 flex items-center gap-1.5 leading-normal">
                      <span>⚠</span>
                      <span>ERROR: {chatError}</span>
                    </div>
                  )}
                </div>

                {/* Instant Strategy Query Pill Suggestions */}
                <div className="flex flex-wrap items-center gap-2 text-xxs">
                  <span className="text-[#8A8F8C] font-semibold uppercase tracking-wider">Suggested Queries:</span>
                  {[
                    "How to choose an Optional Subject?",
                    "Underlining rules for GS-2 & GS-3",
                    "How to manage answer writing speed?",
                    "Suggest books for Polity & Ethics",
                    "My target evaluation feedback trends"
                  ].map((phrase, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={isChatSending}
                      onClick={() => {
                        setCurrentChatInput(phrase);
                      }}
                      className="px-3 py-1 bg-[#F2EFE9] border border-[#E5E1D8] rounded-full text-[#5A605C] hover:bg-[#E5E1D8] transition font-medium cursor-pointer disabled:opacity-50"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>

                {/* Live Dialog Text Input Form */}
                <form onSubmit={handleSendChatMessage} className="flex gap-2.5">
                  <input
                    type="text"
                    value={currentChatInput}
                    onChange={(e) => setCurrentChatInput(e.target.value)}
                    placeholder="Ask JNV Expert about optional choice, dynamic reports, essay schemes, or UPSC checklist..."
                    className="flex-1 text-xs px-4 py-3 bg-[#F9F7F2] border border-[#E5E1D8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#5A6C57] text-[#3C403D]"
                    disabled={isChatSending}
                    required
                  />
                  <button
                    type="submit"
                    className="px-5 bg-[#5A6C57] hover:bg-[#435240] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 shadow-sm shrink-0 cursor-pointer disabled:opacity-50"
                    disabled={isChatSending}
                  >
                    <span>Inquire Mentor</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </form>
              </div>

              {/* Group session calendar tracker and 1on1 mentor listing */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Book dynamic 1-on-1 counseling block */}
                <div className="lg:col-span-8 space-y-6">
                  <h3 className="text-sm font-serif font-bold text-[#2D332F] tracking-wide">Select your Dedicated CSE Subject Mentor:</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {mentorsList.length > 0 ? (
                      mentorsList.map((mentor) => (
                        <div key={mentor.id} className="bg-white border border-[#E5E1D8] rounded-xl p-5 shadow-xxs flex flex-col justify-between space-y-4">
                          <div className="space-y-2">
                            <div className="flex justify-between items-start">
                              <span className="text-[11px] font-bold text-[#A67C52] uppercase tracking-wide bg-[#F9F1E7] px-2.5 py-1 rounded">
                                {mentor.role}
                              </span>
                              <span className="text-xxs text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full font-bold">Verified Coach</span>
                            </div>
                            <h4 className="text-sm font-bold text-[#2D332F]">{mentor.name}</h4>
                            <p className="text-xs text-[#5A605C] italic">Focus Areas: {mentor.topic}</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleBookSession(mentor.id, mentor.name)}
                            className={`w-full py-2.5 rounded-lg text-xs font-bold uppercase transition tracking-wider cursor-pointer ${
                              bookedMentors.includes(mentor.id)
                                ? "bg-[#5A6C57] text-white"
                                : "bg-white border border-[#5A6C57] text-[#5A6C57] hover:bg-[#F2EFE9]"
                            }`}
                          >
                            {bookedMentors.includes(mentor.id) ? "✓ Slot Booked (Click to Cancel)" : "Book 1-on-1 Counseling"}
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="col-span-2 text-center text-xs text-[#8A8F8C] py-10 bg-white rounded-xl border border-dashed border-[#E5E1D8]">
                        Loading active mentores directory dataset...
                      </div>
                    )}
                  </div>

                  {/* Strategy Formulation and Roadmap */}
                  <div className="bg-white border border-[#E5E1D8] rounded-xl p-6 space-y-4 shadow-xxs">
                    <h3 className="text-sm font-serif font-bold text-[#2D332F] flex items-center gap-1.5 border-b border-[#F2EFE9] pb-3">
                      <Layers className="h-4.5 w-4.5 text-[#5A6C57]" />
                      <span>Yearly UPSC Mains Strategy Roadmaps</span>
                    </h3>

                    <div className="space-y-4 text-xs text-[#3C403D]">
                      <div>
                        <span className="font-bold text-[#5A6C57] text-xs">Phase 1: Syllabus Core Mastery & Static NCERT (Month 1-5)</span>
                        <p className="text-[11px] text-[#5A605C] mt-1 leading-relaxed">
                          Read Class 11 and 12 Polity, History and Geography NCERT textbooks thoroughly. Develop small daily logs of constitutional provisions. Begin optional basic reading OP Gauba or Savindra Singh.
                        </p>
                      </div>

                      <div className="border-t border-[#F2EFE9] pt-3">
                        <span className="font-bold text-[#5A6C57] text-xs">Phase 2: Answer Crafting & Daily Copy Checks (Month 6-9)</span>
                        <p className="text-[11px] text-[#5A605C] mt-1 leading-relaxed">
                          Write at least 2 answers daily. Submit copies on our **Personalized Evaluation Desk** to map score levels and correct grammar spacing or structure alignment error margins.
                        </p>
                      </div>

                      <div className="border-t border-[#F2EFE9] pt-3">
                        <span className="font-bold text-[#5A6C57] text-xs">Phase 3: Value Additions & Revision (Month 10-12)</span>
                        <p className="text-[11px] text-[#5A605C] mt-1 leading-relaxed">
                          Incorporate schematic sketches, geography regional mappings, flow diagram pathways, committee notes, and direct quotes across standard papers. Use target feedback guidelines to maximize score counts.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live upcoming doubt video sessions schedule */}
                <div className="lg:col-span-4 space-y-6">
                  <div className="bg-[#F9F1E7] border border-[#E8DCCB] rounded-2xl p-5 space-y-4">
                    <span className="text-[10px] font-extrabold uppercase text-[#A67C52] tracking-wider block">Live Doubt Video Sessions Calendar</span>
                    
                    <div className="space-y-4">
                      {liveSessions.length > 0 ? (
                        liveSessions.map((sess) => (
                          <div key={sess.id} className="bg-white p-4 rounded-xl border border-[#E8DCCB] relative overflow-hidden">
                            <span className={`absolute top-2 right-2 text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase ${
                              sess.status === "Upcoming" ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-500"
                            }`}>
                              {sess.status}
                            </span>
                            
                            <h4 className="text-xs font-bold text-[#5C4033] mt-1.5 pr-14 leading-relaxed">{sess.title}</h4>
                            <p className="text-[10px] text-[#8A8F8C] mt-2 font-mono">Timing: {sess.time}</p>
                            <p className="text-[11px] text-[#3C403D] font-serif italic mt-1">Conducted by: {sess.mentor}</p>
                            
                            <div className="mt-3.5 flex justify-between items-center bg-[#F9F7F2] p-2 rounded-lg border border-[#E8DCCB]">
                              <span className="text-[10px] font-mono select-all text-[#8A8F8C]">Type: Live Jitsi/Google-Meet</span>
                              <a 
                                href={sess.link} 
                                target="_blank" 
                                rel="noreferrer"
                                className="px-3.5 py-1.5 bg-[#596c57] hover:bg-[#495c47] text-white rounded text-[10px] font-bold select-none cursor-pointer"
                              >
                                {sess.status === "Upcoming" ? "Add to Calendar" : "View Recorded"}
                              </a>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-[#8A8F8C] text-center">No video schedules are lined up today.</p>
                      )}
                    </div>
                  </div>

                  {/* Topper checklist metrics */}
                  <div className="bg-white border border-[#E5E1D8] rounded-xl p-5 space-y-3">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#8A8F8C] block">Weekly Mentor Quality Promise</span>
                    <ul className="text-xs text-[#3C403D] space-y-2">
                      <li className="flex items-start gap-2">
                        <span className="text-xs">✓</span>
                        <p className="text-[11px] text-[#5A605C]">Toppers check handwriting styles & layout constraints inside the margins.</p>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-xs">✓</span>
                        <p className="text-[11px] text-[#5A605C]">Individual diagnostic feedback highlighting standard weak areas.</p>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-xs">✓</span>
                        <p className="text-[11px] text-[#5A605C]">Step guidance templates targeting dynamic 1-on-1 slot sessions.</p>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Resources & standard booklist Tab Content */}
          {activeTab === "resources" && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-[#E5E1D8] pb-4">
                <h1 className="text-2xl font-serif font-bold text-[#2D332F]">Syllabus Booklist & Recommended Study resources</h1>
                <p className="text-xs text-[#8A8F8C] mt-1">
                  Which standards and reference assets do model aspirants use to crack Civil Mains? Direct overview categorised by paper depth.
                </p>
              </div>

              {/* Standard Resources dynamic list */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {resources.length > 0 ? (
                  resources.map((res) => (
                    <div key={res.id} className="bg-white border border-[#E5E1D8] rounded-xl p-5 shadow-xxs space-y-4">
                      <div className="flex justify-between items-center border-b border-[#F2EFE9] pb-3">
                        <span className="bg-[#5A6C57] text-white text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded">
                          {res.category}
                        </span>
                        
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          res.importance === "Essential" 
                            ? "bg-red-50 text-red-700 border border-red-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          {res.importance} Reading
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="text-sm font-bold text-[#2D332F]">{res.title}</h4>
                        <p className="text-xs text-[#5A605C] font-semibold">Standard Reference Booklist:</p>
                        <p className="text-xs bg-[#F9F7F2] p-2.5 rounded border border-[#E5E1D8] font-serif italic text-[#3C403D]">
                          {res.standardResource}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-[#8A8F8C] uppercase block tracking-wider">How to read efficiently:</span>
                        <p className="text-xs text-[#3C403D] leading-relaxed">
                          {res.howToRead}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 text-center text-xs text-[#8A8F8C] py-16 bg-white rounded-xl border border-dashed border-[#E5E1D8]">
                    Loading curated syllabus standard booklist logs...
                  </div>
                )}
              </div>

              {/* Static resources section */}
              <div className="p-6 bg-[#F9F1E7] border border-[#E8DCCB] rounded-2xl space-y-3">
                <h4 className="text-sm font-bold text-[#5C4033] font-serif">Aspirant Note: Beware of standard resource overload!</h4>
                <p className="text-xs text-[#3C403D] leading-relaxed">
                  The primary secret of Civil Services is "Limited Booklist, Unlimited Revisions". Rather than reading 5 different magazines on the same current affairs topic, revise a single standard summary (like PRS portal or weekly current affairs modules) 5 times, and practice structural points inside the **Answer Writing Evaluation Desk** until presentation speed settles. 
                </p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* 4. Footer according to Natural Tones standard dashboard specifications */}
      <footer className="h-10 bg-[#5A6C57] text-[#E8EDEA] flex items-center justify-between px-4 sm:px-8 text-[10px] font-medium opacity-95">
        <span>JNV Civil Service Evaluation Platform © 2026</span>
        <div className="flex gap-6">
          <span className="hidden sm:inline">24-hour Professional Response Guarantee</span>
          <span>Verified Toppers & Evaluators: 142 Active</span>
          <span>V2.5 Stable Production Mode</span>
        </div>
      </footer>

      {/* Email Login Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2D332F]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border-2 border-[#5A6C57] rounded-2xl w-full max-w-sm p-5 relative shadow-2xl animate-fade-in space-y-4">
            
            <button 
              onClick={() => setIsLoginModalOpen(false)}
              className="absolute top-4 right-4 text-[#8A8F8C] hover:text-[#2D332F] text-sm font-bold transition cursor-pointer"
            >
              ✕
            </button>

            <div className="text-center space-y-1">
              <div className="w-10 h-10 bg-[#5A6C57] rounded-xl flex items-center justify-center text-white mx-auto shadow-sm">
                <Lock className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-sm font-serif font-extrabold text-[#2D332F] pt-1.5 uppercase tracking-wide">Aspirant Email login</h3>
              <p className="text-[9px] text-[#8A8F8C] font-semibold">
                Link and secure your JNV copy metrics
              </p>
            </div>

            {loginFeedback && (
              <div className={`p-2.5 rounded-lg text-[10px] font-bold text-center ${
                loginFeedback.startsWith("✓") 
                  ? "bg-emerald-50 text-emerald-850 border border-emerald-100" 
                  : "bg-amber-50 text-amber-850 border border-amber-100"
              }`}>
                {loginFeedback}
              </div>
            )}

            {userEmail ? (
              <div className="space-y-3.5 text-center">
                <div className="p-3.5 bg-white border border-[#E5E1D8] rounded-xl space-y-1">
                  <span className="text-[8px] text-[#8A8F8C] uppercase font-mono font-extrabold block">Active Account Session</span>
                  <p className="text-xs font-bold text-[#2D332F]">{userEmail}</p>
                  <p className="text-[9px] text-[#5A6C57] font-semibold">Profile: JNV (Mains 2026 Aspirant)</p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setIsLoginModalOpen(false)}
                    className="flex-1 py-2 bg-[#FAF9F6] text-[#5A6C57] font-bold border border-[#5A6C57] rounded-lg text-[10px] uppercase hover:bg-[#F2EFE9] transition cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex-1 py-2 bg-red-50 text-red-700 font-bold border border-red-200 rounded-lg text-[10px] uppercase hover:bg-red-100 transition cursor-pointer flex items-center justify-center gap-1"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-extrabold text-[#5A605C] tracking-wide block">Email Address (ईमेल):</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#8A8F8C]">
                        <Mail className="h-4 w-4" />
                      </span>
                      <input
                        type="email"
                        required
                        value={tempEmailInput}
                        onChange={(e) => setTempEmailInput(e.target.value)}
                        placeholder="e.g. jnv.aspirant@gmail.com"
                        className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-[#E5E1D8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#5A6C57] text-[#2D332F]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-extrabold text-[#5A605C] tracking-wide block">Password (पासवर्ड):</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#8A8F8C]">
                        <Lock className="h-4 w-4" />
                      </span>
                      <input
                        type="password"
                        required
                        value={tempPasswordInput}
                        onChange={(e) => setTempPasswordInput(e.target.value)}
                        placeholder="••••••••"
                        className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-[#E5E1D8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#5A6C57] text-[#2D332F]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-1.5">
                  <button
                    type="submit"
                    disabled={isAuthLoading}
                    className="w-full py-2 bg-[#5A6C57] text-white hover:bg-[#4a5a48] transition rounded-lg text-[10px] font-bold uppercase shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1"
                  >
                    {isAuthLoading ? (
                      <span className="animate-spin text-white">⏳</span>
                    ) : (
                      <LogIn className="h-3.5 w-3.5" />
                    )}
                    <span>Secure Sign In</span>
                  </button>
                  <p className="text-[8px] text-[#8A8F8C] text-center italic mt-1 leading-normal">
                    You remain logged in as JNV. Entering your email secures your evaluation history across sessions.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
