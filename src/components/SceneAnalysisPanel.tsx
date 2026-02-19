import { useState } from 'react';
import { SceneData } from '@/lib/types';
import { Search, ChevronDown, ChevronUp, Star, Zap, Target } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface SceneAnalysisPanelProps {
  scenes: SceneData[];
  onSelectScene: (scene: SceneData) => void;
}

function IntensityBar({ value, max = 10 }: { value: number; max?: number }) {
  const pct = (value / max) * 100;
  const color = value <= 3 ? 'bg-intensity-low' : value <= 6 ? 'bg-intensity-mid' : 'bg-intensity-high';
  return (
    <div className="flex items-center gap-2">
      <div className="w-24 h-2 bg-secondary rounded-full overflow-hidden">
        <div className={`intensity-bar ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-muted-foreground w-4">{value}</span>
    </div>
  );
}

export default function SceneAnalysisPanel({ scenes, onSelectScene }: SceneAnalysisPanelProps) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);

  const filtered = scenes.filter(s =>
    s.location.toLowerCase().includes(search.toLowerCase()) ||
    s.characters.some(c => c.toLowerCase().includes(search.toLowerCase())) ||
    s.time_of_day.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-display font-bold text-gradient-gold">Scene Analysis</h2>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search location, character..."
            className="pl-9 bg-secondary border-border"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map(scene => (
          <div key={scene.scene_number} className="glass-card overflow-hidden">
            <button
              className="w-full p-4 flex items-center gap-4 text-left hover:bg-secondary/30 transition-colors"
              onClick={() => setExpanded(expanded === scene.scene_number ? null : scene.scene_number)}
            >
              <span className="text-primary font-display font-bold text-lg w-8">
                {String(scene.scene_number).padStart(2, '0')}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium truncate">{scene.location}</p>
                  {scene.interval_candidate && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-primary/15 text-primary border border-primary/30">INTERVAL</span>
                  )}
                  {scene.hero_elevation_moment && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-intensity-high/15 text-intensity-high border border-intensity-high/30">HERO</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{scene.time_of_day} · {scene.characters.join(', ')}</p>
              </div>
              <div className="hidden md:flex items-center gap-6">
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1">Action</p>
                  <IntensityBar value={scene.action_intensity} />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1">Emotion</p>
                  <IntensityBar value={scene.emotional_intensity} />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1">Complexity</p>
                  <IntensityBar value={scene.production_complexity} />
                </div>
              </div>
              {expanded === scene.scene_number ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {expanded === scene.scene_number && (
              <div className="px-4 pb-4 border-t border-border/50 pt-4 space-y-4 animate-fade-in">
                <p className="text-sm text-muted-foreground">{scene.description}</p>

                {/* AI Cinematic Intelligence */}
                {scene.cinematic_summary && (
                  <div className="glass-card p-3 border border-primary/20">
                    <p className="text-xs text-primary font-semibold mb-1 flex items-center gap-1"><Star className="h-3 w-3" /> Cinematic Summary</p>
                    <p className="text-sm text-foreground/80">{scene.cinematic_summary}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {scene.dominant_emotion && (
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground">Dominant Emotion</p>
                      <p className="text-sm font-semibold text-primary capitalize">{scene.dominant_emotion}</p>
                    </div>
                  )}
                  {scene.narrative_momentum !== undefined && (
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground">Momentum</p>
                      <p className="text-sm font-semibold">{scene.narrative_momentum}/10</p>
                    </div>
                  )}
                  {scene.commercial_impact_score !== undefined && (
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground">Commercial Impact</p>
                      <p className="text-sm font-semibold">{scene.commercial_impact_score}/10</p>
                    </div>
                  )}
                </div>

                {/* Market Fit Scores */}
                {scene.market_fit_scores && (
                  <div>
                    <p className="text-[10px] text-muted-foreground mb-2 flex items-center gap-1"><Target className="h-3 w-3" /> Market Fit</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(scene.market_fit_scores).map(([market, score]) => (
                        <span key={market} className="px-2 py-1 rounded-full text-[10px] font-medium bg-secondary border border-border capitalize">
                          {market}: <span className="text-primary">{score}/10</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex md:hidden flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Action</span>
                    <IntensityBar value={scene.action_intensity} />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Emotion</span>
                    <IntensityBar value={scene.emotional_intensity} />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Complexity</span>
                    <IntensityBar value={scene.production_complexity} />
                  </div>
                </div>
                <button
                  onClick={() => onSelectScene(scene)}
                  className="text-sm text-primary hover:underline font-medium"
                >
                  → Explore Visually in Director Mode
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
