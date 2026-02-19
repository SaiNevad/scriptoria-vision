import { useState } from 'react';
import { ProductionRiskAssessment, SceneData } from '@/lib/types';
import { AlertTriangle, Loader2, Shield, CloudRain, Users, Calendar, Clapperboard, Sparkles, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ProductionRiskPanelProps {
  scenes: SceneData[];
  initialRisk?: ProductionRiskAssessment;
  onRiskLoaded?: (risk: ProductionRiskAssessment) => void;
}

function RiskMeter({ value, label, icon: Icon }: { value: number; label: string; icon: React.ElementType }) {
  const color = value <= 3 ? 'text-intensity-low' : value <= 6 ? 'text-intensity-mid' : 'text-intensity-high';
  const barColor = value <= 3 ? 'bg-intensity-low' : value <= 6 ? 'bg-intensity-mid' : 'bg-intensity-high';
  return (
    <div className="glass-card p-4 space-y-2">
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${color}`} />
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <p className={`text-2xl font-display font-bold ${color}`}>{value}<span className="text-sm text-muted-foreground">/10</span></p>
      <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${barColor} transition-all duration-700`} style={{ width: `${value * 10}%` }} />
      </div>
    </div>
  );
}

const MOCK_RISK: ProductionRiskAssessment = {
  overall_risk_score: 7,
  risk_factors: [
    "Night forest combat scene requires extensive safety coordination",
    "Large-scale battle sequence with 1000+ extras",
    "Multiple ornate period sets (palace, temple) need construction",
    "Key talent required across majority of scenes",
  ],
  hidden_cost_drivers: [
    "Animal handlers may be needed for horse sequences",
    "Period-accurate wardrobe for large cast",
    "Weapons choreography insurance premiums",
    "Mountain temple location accessibility costs",
  ],
  schedule_complexity_score: 8,
  vfx_dependency_score: 7,
  crowd_management_risk: 8,
  weather_dependency_risk: 6,
  star_scheduling_risk: 7,
};

export default function ProductionRiskPanel({ scenes, initialRisk, onRiskLoaded }: ProductionRiskPanelProps) {
  const [risk, setRisk] = useState<ProductionRiskAssessment | null>(initialRisk || null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const analyzeRisk = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('production-risk-advisor', {
        body: { scenes },
      });
      if (error) throw error;
      if (data?.overall_risk_score !== undefined) {
        setRisk(data);
        onRiskLoaded?.(data);
      } else {
        toast({ title: 'Using preview data', description: 'AI risk analysis unavailable, showing sample results.' });
        setRisk(MOCK_RISK);
        onRiskLoaded?.(MOCK_RISK);
      }
    } catch (err: any) {
      console.error('Risk analysis error:', err);
      if (err?.message?.includes('429') || err?.status === 429) {
        toast({ title: 'Rate limited', description: 'Please wait and try again.', variant: 'destructive' });
      } else if (err?.message?.includes('402') || err?.status === 402) {
        toast({ title: 'Credits required', description: 'Please add credits.', variant: 'destructive' });
      } else {
        toast({ title: 'Using preview data', description: 'Showing sample risk analysis.' });
      }
      setRisk(MOCK_RISK);
      onRiskLoaded?.(MOCK_RISK);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-display font-bold text-gradient-gold">Production Risk Advisor</h2>
        {!risk && (
          <Button onClick={analyzeRisk} disabled={loading} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? 'Analyzing Risks...' : 'Analyze Production Risk'}
          </Button>
        )}
      </div>

      {loading && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass-card p-4 h-28 cinematic-loading" />
          ))}
        </div>
      )}

      {!loading && risk && (
        <>
          {/* Overall Risk Score */}
          <div className="glass-card p-6 border-2" style={{ borderColor: risk.overall_risk_score > 6 ? 'hsl(var(--intensity-high) / 0.5)' : risk.overall_risk_score > 3 ? 'hsl(var(--intensity-mid) / 0.5)' : 'hsl(var(--intensity-low) / 0.5)' }}>
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${risk.overall_risk_score > 6 ? 'bg-intensity-high/15' : 'bg-intensity-mid/15'}`}>
                <Shield className={`h-8 w-8 ${risk.overall_risk_score > 6 ? 'text-intensity-high' : 'text-intensity-mid'}`} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Overall Production Risk</p>
                <p className={`text-4xl font-display font-bold ${risk.overall_risk_score > 6 ? 'text-intensity-high' : 'text-intensity-mid'}`}>
                  {risk.overall_risk_score}<span className="text-lg text-muted-foreground">/10</span>
                </p>
              </div>
              <div className="ml-auto">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${risk.overall_risk_score > 6 ? 'bg-intensity-high/15 text-intensity-high' : risk.overall_risk_score > 3 ? 'bg-intensity-mid/15 text-intensity-mid' : 'bg-intensity-low/15 text-intensity-low'}`}>
                  {risk.overall_risk_score > 6 ? 'HIGH RISK' : risk.overall_risk_score > 3 ? 'MODERATE RISK' : 'LOW RISK'}
                </span>
              </div>
            </div>
          </div>

          {/* Risk Meters */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <RiskMeter value={risk.schedule_complexity_score} label="Schedule Complexity" icon={Calendar} />
            <RiskMeter value={risk.vfx_dependency_score} label="VFX Dependency" icon={Clapperboard} />
            <RiskMeter value={risk.crowd_management_risk} label="Crowd Management" icon={Users} />
            <RiskMeter value={risk.weather_dependency_risk} label="Weather Dependency" icon={CloudRain} />
            <RiskMeter value={risk.star_scheduling_risk} label="Star Scheduling" icon={Calendar} />
          </div>

          {/* Risk Factors & Hidden Costs */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="glass-card p-6">
              <h3 className="text-lg font-display font-semibold mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-intensity-high" />
                Risk Factors
              </h3>
              <ul className="space-y-2">
                {risk.risk_factors.map((factor, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-intensity-high mt-0.5 shrink-0">▸</span>
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
            <div className="glass-card p-6">
              <h3 className="text-lg font-display font-semibold mb-3 flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-intensity-mid" />
                Hidden Cost Drivers
              </h3>
              <ul className="space-y-2">
                {risk.hidden_cost_drivers.map((driver, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-intensity-mid mt-0.5 shrink-0">▸</span>
                    {driver}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
