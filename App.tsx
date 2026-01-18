
import React, { useState } from 'react';
import { Search, TrendingUp, Zap, Users, BarChart3, ArrowRight, Loader2, PlayCircle, ExternalLink, Video, AlertCircle } from 'lucide-react';
import { analyzeNiche, generateViralIdeas, generateVideoPreview } from './services/geminiService';
import { TrendAnalysis, ViralIdea, ChartData } from './types';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

// Removed explicit window.aistudio declaration to resolve type conflicts with global AIStudio type.

const mockChartData: ChartData[] = [
  { name: 'Week 1', interest: 45, competition: 30 },
  { name: 'Week 2', interest: 52, competition: 35 },
  { name: 'Week 3', interest: 48, competition: 42 },
  { name: 'Week 4', interest: 61, competition: 40 },
  { name: 'Week 5', interest: 75, competition: 45 },
  { name: 'Week 6', interest: 89, competition: 50 },
];

const App: React.FC = () => {
  const [niche, setNiche] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<TrendAnalysis | null>(null);
  const [ideas, setIdeas] = useState<ViralIdea[]>([]);
  const [activeTab, setActiveTab] = useState<'trends' | 'ideas'>('trends');
  
  // Video generation state
  const [generatingVideoIdx, setGeneratingVideoIdx] = useState<number | null>(null);
  const [videoUrls, setVideoUrls] = useState<Record<number, string>>({});
  const [videoStatus, setVideoStatus] = useState<string>('');

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!niche.trim()) return;

    setLoading(true);
    try {
      const trendResult = await analyzeNiche(niche);
      setAnalysis(trendResult);
      
      const viralIdeas = await generateViralIdeas(niche, trendResult.trendingTopics);
      setIdeas(viralIdeas);
      
      setActiveTab('trends');
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVideo = async (idx: number, idea: ViralIdea) => {
    try {
      // Accessing aistudio from window using casting to ensure compatibility with pre-configured environment.
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await (window as any).aistudio.openSelectKey();
        // Proceeding after opening key selector as per instructions to handle potential race condition.
      }

      setGeneratingVideoIdx(idx);
      const url = await generateVideoPreview(
        `High energy YouTube thumbnail style video for: ${idea.title}. Format: ${idea.format}. Concept: ${idea.hook}`,
        (msg) => setVideoStatus(msg)
      );
      setVideoUrls(prev => ({ ...prev, [idx]: url }));
    } catch (error: any) {
      console.error("Video generation error:", error);
      // Reset key selection state and prompt if "Requested entity was not found" error occurs.
      if (error.message.includes("Requested entity was not found")) {
        alert("Please select a valid paid API key for video generation.");
        await (window as any).aistudio.openSelectKey();
      } else {
        alert(`Video generation failed: ${error.message}`);
      }
    } finally {
      setGeneratingVideoIdx(null);
      setVideoStatus('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 glass-panel border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">ViralGrow <span className="gradient-text">AI</span></h1>
          </div>
          <div className="hidden md:flex gap-6 text-sm font-medium">
            <a href="#" className="hover:text-indigo-400 transition-colors">Dashboard</a>
            <a href="#" className="hover:text-indigo-400 transition-colors">Templates</a>
            <a href="#" className="hover:text-indigo-400 transition-colors">Pricing</a>
          </div>
          <button 
            onClick={async () => await (window as any).aistudio.openSelectKey()}
            className="bg-white text-slate-900 px-4 py-2 rounded-full text-sm font-bold hover:bg-slate-200 transition-all"
          >
            Switch API Key
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Hero & Search */}
        <section className="text-center mb-16">
          <h2 className="text-4xl md:text-6xl font-extrabold mb-6">
            Predict Your Next <span className="gradient-text">Viral Hit</span>
          </h2>
          <p className="text-slate-400 text-lg mb-8 max-w-2xl mx-auto">
            Leverage real-time YouTube data and audience psychology to discover high-growth niches and video concepts before they trend.
          </p>
          
          <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
            <input 
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Enter your niche (e.g., 'Retro Gaming', 'AI Productivity', 'Van Life')..."
              className="w-full bg-slate-900/50 border border-white/10 rounded-2xl py-5 px-6 pl-14 text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-white"
            />
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 w-6 h-6" />
            <button 
              disabled={loading}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Zap className="w-4 h-4" /> Analyze</>}
            </button>
          </form>
        </section>

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
            <p className="text-indigo-400 font-medium animate-pulse">Analyzing real-time YouTube trends and audience behavior...</p>
          </div>
        )}

        {analysis && !loading && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Summary Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard icon={<TrendingUp className="text-emerald-400" />} label="Growth Velocity" value={analysis.engagementMetrics.velocity} subValue={`${analysis.engagementMetrics.growth}% month-over-month`} />
              <StatCard icon={<Users className="text-blue-400" />} label="Competition" value={analysis.engagementMetrics.competition} subValue="Based on current saturation" />
              <StatCard icon={<BarChart3 className="text-purple-400" />} label="Audience Interest" value="Explosive" subValue="High retention potential" />
            </div>

            {/* Main Tabs */}
            <div className="flex gap-4 border-b border-white/10 pb-4">
              <button 
                onClick={() => setActiveTab('trends')}
                className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'trends' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Trend Analysis
              </button>
              <button 
                onClick={() => setActiveTab('ideas')}
                className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'ideas' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Viral Ideas
              </button>
            </div>

            {activeTab === 'trends' ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Market Summary */}
                <div className="glass-panel rounded-3xl p-8">
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-400" /> Market Intelligence
                  </h3>
                  <div className="prose prose-invert max-w-none text-slate-300 leading-relaxed mb-8">
                    {analysis.summary.split('\n').map((line, i) => (
                      <p key={i} className="mb-4">{line}</p>
                    ))}
                  </div>
                  
                  {analysis.sources.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-white/5">
                      <h4 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Real-time Grounding Sources</h4>
                      <div className="space-y-3">
                        {analysis.sources.map((source, i) => (
                          <a 
                            key={i} 
                            href={source.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-colors border border-white/5"
                          >
                            <span className="text-sm truncate mr-4">{source.title}</span>
                            <ExternalLink className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Data Visuals */}
                <div className="flex flex-col gap-8">
                  <div className="glass-panel rounded-3xl p-8 flex-1">
                    <h3 className="text-xl font-bold mb-6">Niche Interest Over Time</h3>
                    <div className="h-[250px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={mockChartData}>
                          <defs>
                            <linearGradient id="colorInt" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                          <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                          <YAxis stroke="#64748b" fontSize={12} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #ffffff20', borderRadius: '12px' }}
                            itemStyle={{ color: '#f8fafc' }}
                          />
                          <Area type="monotone" dataKey="interest" stroke="#6366f1" fillOpacity={1} fill="url(#colorInt)" strokeWidth={3} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="glass-panel rounded-3xl p-8">
                    <h3 className="text-xl font-bold mb-6">Top Trending Sub-Topics</h3>
                    <div className="space-y-4">
                      {analysis.trendingTopics.map((topic, i) => (
                        <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-indigo-500/50 transition-all cursor-default">
                          <span className="font-medium">{topic}</span>
                          <span className="text-xs bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full font-bold uppercase">Trending</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ideas.map((idea, i) => (
                  <div key={i} className="glass-panel rounded-3xl p-6 flex flex-col border border-indigo-500/10 hover:border-indigo-500/30 transition-all hover:-translate-y-1 relative overflow-hidden group">
                    {/* Video Loading Overlay */}
                    {generatingVideoIdx === i && (
                      <div className="absolute inset-0 z-20 bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                        <p className="text-sm font-bold text-white mb-2">Veo 3.1 Generating...</p>
                        <p className="text-xs text-indigo-300 animate-pulse">{videoStatus}</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold uppercase bg-slate-800 text-slate-400 px-3 py-1 rounded-lg">
                        {idea.format}
                      </span>
                      <div className="flex items-center gap-1 text-emerald-400">
                        <Zap className="w-4 h-4 fill-current" />
                        <span className="text-sm font-bold">{idea.potentialScore}</span>
                      </div>
                    </div>
                    
                    {videoUrls[i] ? (
                      <div className="mb-4 rounded-2xl overflow-hidden aspect-video bg-black border border-white/10 shadow-lg">
                        <video 
                          src={videoUrls[i]} 
                          controls 
                          autoPlay 
                          loop 
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="mb-4 aspect-video bg-slate-900/80 rounded-2xl border border-dashed border-white/10 flex flex-col items-center justify-center group-hover:bg-slate-900 transition-colors">
                        <Video className="w-8 h-8 text-slate-700 mb-2" />
                        <p className="text-[10px] uppercase tracking-widest text-slate-600 font-bold">Preview not generated</p>
                      </div>
                    )}

                    <h4 className="text-xl font-bold mb-4 line-clamp-2 leading-tight">
                      {idea.title}
                    </h4>
                    
                    <div className="bg-slate-900/50 rounded-2xl p-4 mb-4 border border-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <PlayCircle className="w-4 h-4 text-rose-500" />
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">The Hook (First 5s)</span>
                      </div>
                      <p className="text-sm italic text-slate-300">"{idea.hook}"</p>
                    </div>

                    <div className="mt-auto space-y-3">
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Psychology Trigger</p>
                        <p className="text-sm text-indigo-300 font-medium">{idea.psychologyInsight}</p>
                      </div>
                      
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleGenerateVideo(i, idea)}
                          disabled={generatingVideoIdx !== null}
                          className="flex-1 py-2.5 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-xl font-bold text-xs hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <Video className="w-4 h-4" /> {videoUrls[i] ? 'Regenerate' : 'Veo Preview'}
                        </button>
                        <button className="flex-1 py-2.5 bg-white text-slate-900 rounded-xl font-bold text-xs hover:bg-slate-200 transition-colors flex items-center justify-center gap-2">
                          Outline <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!analysis && !loading && (
          <section className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-10 opacity-60">
             <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/10">
                  <Users className="w-8 h-8 text-indigo-400" />
                </div>
                <h4 className="font-bold mb-2">Niche Mastery</h4>
                <p className="text-sm text-slate-400">Analyze saturation and growth potential for any content category.</p>
             </div>
             <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/10">
                  <TrendingUp className="w-8 h-8 text-emerald-400" />
                </div>
                <h4 className="font-bold mb-2">Real-time Trends</h4>
                <p className="text-sm text-slate-400">Powered by Gemini Search to catch trends while they're fresh.</p>
             </div>
             <div className="text-center">
                <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/10">
                  <Zap className="w-8 h-8 text-amber-400" />
                </div>
                <h4 className="font-bold mb-2">Veo Previews</h4>
                <p className="text-sm text-slate-400">Instantly visualize your hooks with Google's high-fidelity video model.</p>
             </div>
          </section>
        )}
      </main>
      
      <footer className="mt-20 border-t border-white/5 py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-slate-500 text-sm">© 2025 ViralGrow AI. Data-driven growth for creators.</p>
          <div className="flex gap-8 text-slate-500 text-sm">
            <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-white transition-colors">
              <AlertCircle className="w-3 h-3" /> Billing Info
            </a>
            <a href="#" className="hover:text-white transition-colors">YouTube</a>
            <a href="#" className="hover:text-white transition-colors">Discord</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string; subValue: string }> = ({ icon, label, value, subValue }) => (
  <div className="glass-panel rounded-3xl p-6 flex items-start gap-4">
    <div className="bg-slate-900 p-3 rounded-2xl border border-white/5">
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-slate-400 mt-1">{subValue}</p>
    </div>
  </div>
);

export default App;
