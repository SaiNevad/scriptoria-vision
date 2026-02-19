import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { scenes, modification } = await req.json();
    if (!scenes || !Array.isArray(scenes) || !modification) {
      return new Response(JSON.stringify({ error: "Scenes array and modification parameters are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const sceneSummaries = scenes.map((s: any) =>
      `Scene ${s.scene_number}: ${s.location} (${s.time_of_day}), Action: ${s.action_intensity}/10, Emotion: ${s.emotional_intensity}/10, Complexity: ${s.production_complexity}/10 - ${s.description}`
    ).join("\n");

    const modDesc = `Modifications requested:
- Action intensity change: ${modification.action_intensity_delta > 0 ? '+' : ''}${modification.action_intensity_delta}
- Emotional drama change: ${modification.emotional_drama_delta > 0 ? '+' : ''}${modification.emotional_drama_delta}
- Star tier: ${modification.star_tier_change}
- Target market: ${modification.target_market}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are a film production strategist and narrative analyst. Given a screenplay's scene breakdown and requested modifications, simulate the impact on emotion curves, budget projections, market viability, and narrative strength. Budget projections should be multipliers (0.5-3.0) relative to a baseline. Market viability shifts should be delta values (-50 to +50). Use the simulate_narrative_adjustment tool.`,
          },
          {
            role: "user",
            content: `Simulate the impact of these changes on the screenplay:\n\n${sceneSummaries}\n\n${modDesc}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "simulate_narrative_adjustment",
              description: "Simulate the impact of narrative/production modifications",
              parameters: {
                type: "object",
                properties: {
                  adjusted_emotion_curve: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        scene_number: { type: "number" },
                        overall_intensity: { type: "number", description: "Adjusted overall intensity 0-10" },
                      },
                      required: ["scene_number", "overall_intensity"],
                      additionalProperties: false,
                    },
                  },
                  adjusted_budget_projection: {
                    type: "object",
                    properties: {
                      telugu: { type: "number", description: "Budget multiplier for Telugu market" },
                      bollywood: { type: "number", description: "Budget multiplier for Bollywood" },
                      hollywood: { type: "number", description: "Budget multiplier for Hollywood" },
                      korean: { type: "number", description: "Budget multiplier for Korean" },
                      general: { type: "number", description: "Budget multiplier for General" },
                    },
                    required: ["telugu", "bollywood", "hollywood", "korean", "general"],
                    additionalProperties: false,
                  },
                  market_viability_shift: {
                    type: "object",
                    properties: {
                      telugu: { type: "number", description: "Viability shift delta for Telugu" },
                      bollywood: { type: "number", description: "Viability shift delta for Bollywood" },
                      hollywood: { type: "number", description: "Viability shift delta for Hollywood" },
                      korean: { type: "number", description: "Viability shift delta for Korean" },
                      general: { type: "number", description: "Viability shift delta for General" },
                    },
                    required: ["telugu", "bollywood", "hollywood", "korean", "general"],
                    additionalProperties: false,
                  },
                  narrative_strength_delta: { type: "number", description: "Change in narrative strength -100 to +100" },
                },
                required: ["adjusted_emotion_curve", "adjusted_budget_projection", "market_viability_shift", "narrative_strength_delta"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "simulate_narrative_adjustment" } },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429 || status === 402) {
        return new Response(JSON.stringify({ error: status === 429 ? "Rate limited" : "Payment required" }), {
          status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${status}`);
    }

    const result = await response.json();
    const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      const parsed = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "No result" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("whatif-simulator error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
