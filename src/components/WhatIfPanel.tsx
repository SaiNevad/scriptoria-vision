import { useState } from 'react';
import { SceneData, EmotionData, Market, MARKET_CONFIG, WhatIfModification, WhatIfResult } from '@/lib/types';
import { Loader2, Sparkles, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

interface WhatIfPanelProps {
  scenes: SceneData[];
  emotions: EmotionData[];
}

const MOCK_WHATIF: WhatIfResult = {
  adjusted_emotion_curve: [
    { scene_number: 1, overall_intensity: 6 },
    { scene_number: 2, overall_intensity: 5 },
    { scene_number: 3, overall_intensity: 8 },
    { scene_number: 4, overall_intensity: 7 },
    { scene_number: 5, overall_intensity: 9 },
    { scene_number: 6, overall_intensity: 8 },
  ],
  adjusted_budget_projection: { telugu: 1.3, bollywood: 1.2, hollywood: 1.1, korean: 1.15, general: 1.2 },
  market_viability_shift: { telugu: 10, bollywood: 5, hollywood: -5, korean: 0, general: 3 },
  narrative_strength_delta: 12,
};

function DeltaBadge({ value, suffix = '' }: { value: number; suffix?: string }) {
  if (value > 0) return <span className="text-intensity-low text-sm font-semibold flex items-center gap-0.5"><TrendingUp className="h-3 w-3" />+{value}{suffix}</span>;
  if (value < 0) return <span className="text-intensity-high text-sm font-semibold flex items-center gap-0.5"><TrendingDown className="h-3 w-3" />{value}{suffix}</span>;
  return <span className="text-muted-foreground text-sm flex items-center gap-0.5"><Minus className="h-3 w-3" />0{suffix}</span>;
}

export default function WhatIfPanel({ scenes, emotions }: WhatIfPanelProps) {
  const [actionDelta, setActionDelta] = useState(0);
  const [emotionDelta, setEmotionDelta] = useState(0);
  const [starTier, setStarTier] = useState<'upgrade' | 'downgrade' | 'same'>('same');
  const [targetMarket, setTargetMarket] = useState<Market>('telugu');
  const [result, setResult] = useState<WhatIfResult | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const simulate = async () => {
    setLoading(true);
    const modification: WhatIfModification = {
      action_intensity_delta: actionDelta,
      emotional_drama_delta: emotionDelta,
      star_tier_change: starTier,
      target_market: targetMarket,
    };
    try {
      const { data, error } = await supabase.functions.invoke('whatif-simulator', {
        body: { scenes, modification },
      });
      if (error) throw error;
      if (data?.adjusted_emotion_curve) {
        setResult(data);
      } else {
        toast({ title: 'Using preview data', description: 'AI simulation unavailable, showing sample.' });
        setResult(MOCK_WHATIF);
      }
    } catch (err: any) {
      console.error('What-if simulation error:', err);
      if (err?.message?.includes('429') || err?.status === 429) {
        toast({ title: 'Rate limited', description: 'Please wait.', variant: 'destructive' });
      } else if (err?.message?.includes('402') || err?.status === 402) {
        toast({ title: 'Credits required', variant: 'destructive' });
      } else {
        toast({ title: 'Using preview data', description: 'Showing sample simulation.' });
      }
      setResult(MOCK_WHATIF);
    } finally {
      setLoading(false);
    }
  };

  // Merge original + adjusted for comparison chart
  const comparisonData = emotions.map(e => {
    const adjusted = result?.adjusted_emotion_curve.find(a => a.scene_number === e.scene_number);
    return {
      scene_number: e.scene_number,
      original: e.overall_intensity,
      adjusted: adjusted?.overall_intensity ?? e.overall_intensity,
    };
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-display font-bold text-gradient-gold">What-If Simulation</h2>

      {/* Controls */}
      <div className="glass-card p-6 space-y-5">
        <h3 className="font-display font-semibold text-lg">Modify Parameters</h3>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="text-sm text-muted-foreground">Action Intensity</label>
              <span className="text-sm font-medium text-primary">{actionDelta > 0 ? '+' : ''}{actionDelta}</span>
            </div>
            <Slider value={[actionDelta]} onValueChange={v => setActionDelta(v[0])} min={-5} max={5} step={1} />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="text-sm text-muted-foreground">Emotional Drama</label>
              <span className="text-sm font-medium text-primary">{emotionDelta > 0 ? '+' : ''}{emotionDelta}</span>
            </div>
            <Slider value={[emotionDelta]} onValueChange={v => setEmotionDelta(v[0])} min={-5} max={5} step={1} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Star Tier</label>
            <Select value={starTier} onValueChange={(v: 'upgrade' | 'downgrade' | 'same') => setStarTier(v)}>
              <SelectTrigger className="bg-secondary border-border"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="same">Keep Same</SelectItem>
                <SelectItem value="upgrade">Upgrade (A-list)</SelectItem>
                <SelectItem value="downgrade">Downgrade (Newcomers)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Target Market</label>
            <Select value={targetMarket} onValueChange={(v: Market) => setTargetMarket(v)}>
              <SelectTrigger className="bg-secondary border-border"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(MARKET_CONFIG).map(([key, val]) => (
                  <SelectItem key={key} value={key}>{val.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button onClick={simulate} disabled={loading} className="gap-2 w-full sm:w-auto">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? 'Simulating...' : 'Run Simulation'}
        </Button>
      </div>

      {loading && (
        <div className="glass-card p-6 h-80 cinematic-loading" />
      )}

      {!loading && result && (
        <>
          {/* Narrative Strength Delta */}
          <div className="glass-card p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Narrative Strength Impact</p>
              <div className="flex items-center gap-3 mt-1">
                <DeltaBadge value={result.narrative_strength_delta} suffix="%" />
                <span className="text-xs text-muted-foreground">
                  {result.narrative_strength_delta > 0 ? 'Stronger narrative' : result.narrative_strength_delta < 0 ? 'Weaker narrative' : 'No change'}
                </span>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${result.narrative_strength_delta > 0 ? 'bg-intensity-low/15 text-intensity-low' : result.narrative_strength_delta < 0 ? 'bg-intensity-high/15 text-intensity-high' : 'bg-secondary text-muted-foreground'}`}>
              {result.narrative_strength_delta > 10 ? 'SIGNIFICANT GAIN' : result.narrative_strength_delta > 0 ? 'POSITIVE' : result.narrative_strength_delta < -10 ? 'SIGNIFICANT LOSS' : result.narrative_strength_delta < 0 ? 'NEGATIVE' : 'NEUTRAL'}
            </span>
          </div>

          {/* Emotion Comparison Chart */}
          <div className="glass-card p-6">
            <h3 className="text-lg font-display font-semibold mb-4">Emotion Arc: Original vs Adjusted</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={comparisonData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="gradOriginal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(220, 70%, 60%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(220, 70%, 60%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradAdjusted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(43, 60%, 53%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(43, 60%, 53%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 15% 18%)" />
                <XAxis dataKey="scene_number" stroke="hsl(220 10% 55%)" tick={{ fontSize: 12 }} tickFormatter={v => `S${v}`} />
                <YAxis domain={[0, 10]} stroke="hsl(220 10% 55%)" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(220 18% 10%)',
                    border: '1px solid hsl(220 15% 22%)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  labelFormatter={v => `Scene ${v}`}
                />
                <Area type="monotone" dataKey="original" stroke="hsl(220, 70%, 60%)" fill="url(#gradOriginal)" strokeWidth={2} dot={{ r: 3 }} name="Original" />
                <Area type="monotone" dataKey="adjusted" stroke="hsl(43, 60%, 53%)" fill="url(#gradAdjusted)" strokeWidth={2} dot={{ r: 3 }} name="Adjusted" strokeDasharray="5 5" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Market Impact */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="glass-card p-6">
              <h3 className="text-lg font-display font-semibold mb-3">Budget Projection Multipliers</h3>
              <div className="space-y-3">
                {Object.entries(result.adjusted_budget_projection).map(([market, mult]) => (
                  <div key={market} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground capitalize">{MARKET_CONFIG[market as Market]?.label || market}</span>
                    <span className={`text-sm font-semibold ${mult > 1 ? 'text-intensity-high' : mult < 1 ? 'text-intensity-low' : 'text-muted-foreground'}`}>
                      {mult > 1 ? '↑' : mult < 1 ? '↓' : '→'} {mult.toFixed(2)}x
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="glass-card p-6">
              <h3 className="text-lg font-display font-semibold mb-3">Market Viability Shift</h3>
              <div className="space-y-3">
                {Object.entries(result.market_viability_shift).map(([market, shift]) => (
                  <div key={market} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground capitalize">{MARKET_CONFIG[market as Market]?.label || market}</span>
                    <DeltaBadge value={shift} suffix="%" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
