
export interface ViralIdea {
  title: string;
  hook: string;
  format: string;
  psychologyInsight: string;
  potentialScore: number;
}

export interface TrendAnalysis {
  niche: string;
  summary: string;
  trendingTopics: string[];
  engagementMetrics: {
    growth: number;
    competition: string;
    velocity: string;
  };
  sources: { title: string; uri: string }[];
}

export interface ChartData {
  name: string;
  interest: number;
  competition: number;
}
