import { useState } from 'react';
import { EmotionData } from '@/lib/types';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

interface EmotionGraphPanelProps {
  emotions: EmotionData[];
}

const EMOTION_COLORS: Record<string, string> = {
  joy: '#D4AF37',
  sadness: '#6B8DD6',
  anger: '#E05252',
  fear: '#9B6DD7',
  surprise: '#4ECDC4',
  tension: '#FF6B35',
  overall_intensity: '#D4AF37',
  pacing_score: '#A78BFA',
};

const EMOTION_KEYS = ['joy', 'sadness', 'anger', 'fear', 'surprise', 'tension'] as const;

export default function EmotionGraphPanel({ emotions }: EmotionGraphPanelProps) {
  const [activeEmotions, setActiveEmotions] = useState<Set<string>>(new Set(['overall_intensity']));
  const [showPacing, setShowPacing] = useState(false);

  const toggleEmotion = (key: string) => {
    setActiveEmotions(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        if (next.size > 1) next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const allKeys = ['overall_intensity', ...EMOTION_KEYS];
  const hasPacing = emotions.some(e => e.pacing_score !== undefined);
  const hasEngagement = emotions.some(e => e.audience_engagement_probability !== undefined);

  // Summary
  const avgOverall = emotions.reduce((a, e) => a + e.overall_intensity, 0) / emotions.length;
  const peakScene = emotions.reduce((max, e) => e.overall_intensity > max.overall_intensity ? e : max, emotions[0]);
  const dominantEmotion = EMOTION_KEYS.reduce((best, key) => {
    const total = emotions.reduce((a, e) => a + e[key], 0);
    return total > best.total ? { key, total } : best;
  }, { key: '', total: 0 });
  const avgEngagement = hasEngagement
    ? (emotions.reduce((a, e) => a + (e.audience_engagement_probability || 0), 0) / emotions.length).toFixed(0)
    : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-display font-bold text-gradient-gold">Emotion Arc</h2>

      {/* Summary Cards */}
      <div className={`grid gap-4 ${avgEngagement ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-3'}`}>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-display font-bold text-primary">{avgOverall.toFixed(1)}</p>
          <p className="text-xs text-muted-foreground">Avg Intensity</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-display font-bold text-primary">Scene {peakScene.scene_number}</p>
          <p className="text-xs text-muted-foreground">Peak Emotion</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-display font-bold text-primary capitalize">{dominantEmotion.key}</p>
          <p className="text-xs text-muted-foreground">Dominant Emotion</p>
        </div>
        {avgEngagement && (
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-display font-bold text-primary">{avgEngagement}%</p>
            <p className="text-xs text-muted-foreground">Avg Engagement</p>
          </div>
        )}
      </div>

      {/* Toggle Buttons */}
      <div className="flex flex-wrap gap-2">
        {allKeys.map(key => (
          <button
            key={key}
            onClick={() => toggleEmotion(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              activeEmotions.has(key)
                ? 'border-primary/50 bg-primary/15 text-primary'
                : 'border-border text-muted-foreground hover:border-primary/30'
            }`}
          >
            <span
              className="inline-block w-2 h-2 rounded-full mr-1.5"
              style={{ backgroundColor: EMOTION_COLORS[key] }}
            />
            {key === 'overall_intensity' ? 'Overall' : key.charAt(0).toUpperCase() + key.slice(1)}
          </button>
        ))}
        {hasPacing && (
          <button
            onClick={() => setShowPacing(!showPacing)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              showPacing
                ? 'border-primary/50 bg-primary/15 text-primary'
                : 'border-border text-muted-foreground hover:border-primary/30'
            }`}
          >
            <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: EMOTION_COLORS.pacing_score }} />
            Pacing
          </button>
        )}
      </div>

      {/* Chart */}
      <div className="glass-card p-6">
        <ResponsiveContainer width="100%" height={400}>
          <AreaChart data={emotions} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
            <defs>
              {[...allKeys, 'pacing_score'].map(key => (
                <linearGradient key={key} id={`grad-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={EMOTION_COLORS[key]} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={EMOTION_COLORS[key]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 15% 18%)" />
            <XAxis
              dataKey="scene_number"
              stroke="hsl(220 10% 55%)"
              tick={{ fontSize: 12 }}
              tickFormatter={v => `Scene ${v}`}
            />
            <YAxis domain={[0, 10]} stroke="hsl(220 10% 55%)" tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(220 18% 10%)',
                border: '1px solid hsl(220 15% 22%)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelFormatter={v => `Scene ${v}`}
              formatter={(value: number, name: string) => {
                if (name === 'audience_engagement_probability') return [`${value}%`, 'Engagement'];
                if (name === 'pacing_score') return [value, 'Pacing'];
                return [value, name === 'overall_intensity' ? 'Overall' : name.charAt(0).toUpperCase() + name.slice(1)];
              }}
            />
            {allKeys.filter(k => activeEmotions.has(k)).map(key => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                stroke={EMOTION_COLORS[key]}
                fill={`url(#grad-${key})`}
                strokeWidth={2}
                dot={{ r: 4, fill: EMOTION_COLORS[key] }}
                animationDuration={1200}
              />
            ))}
            {showPacing && hasPacing && (
              <Area
                type="monotone"
                dataKey="pacing_score"
                stroke={EMOTION_COLORS.pacing_score}
                fill={`url(#grad-pacing_score)`}
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 3, fill: EMOTION_COLORS.pacing_score }}
                animationDuration={1200}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Per-Scene AI Insights */}
      {hasEngagement && (
        <div className="glass-card p-6">
          <h3 className="text-lg font-display font-semibold mb-4">Audience Engagement by Scene</h3>
          <div className="space-y-2">
            {emotions.map(e => (
              <div key={e.scene_number} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-16">Scene {e.scene_number}</span>
                <div className="flex-1 h-3 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-700"
                    style={{ width: `${e.audience_engagement_probability || 0}%` }}
                  />
                </div>
                <span className="text-xs font-medium w-10 text-right">{e.audience_engagement_probability || 0}%</span>
                {e.dominant_emotion && (
                  <span className="text-[10px] text-muted-foreground capitalize w-16 truncate">{e.dominant_emotion}</span>
                )}
                {e.emotional_shift_from_previous !== undefined && e.emotional_shift_from_previous !== 0 && (
                  <span className={`text-[10px] font-semibold ${e.emotional_shift_from_previous > 0 ? 'text-intensity-low' : 'text-intensity-high'}`}>
                    {e.emotional_shift_from_previous > 0 ? '↑' : '↓'}{Math.abs(e.emotional_shift_from_previous)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
