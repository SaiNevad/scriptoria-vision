import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { scenes } = await req.json();
    if (!scenes || !Array.isArray(scenes)) {
      return new Response(JSON.stringify({ error: "Scenes array is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const sceneSummaries = scenes.map((s: any) =>
      `Scene ${s.scene_number}: ${s.location} (${s.time_of_day}), Characters: ${s.characters?.join(", ")}, Action: ${s.action_intensity}/10, Complexity: ${s.production_complexity}/10 - ${s.description}`
    ).join("\n");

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
            content: `You are a senior film production risk analyst. Evaluate the production risks of a screenplay based on its scene breakdown. Consider VFX dependencies, crowd management, weather risks, star scheduling conflicts, hidden cost overruns, and schedule complexity. Be specific and realistic about risks. Use the evaluate_production_risk tool.`,
          },
          {
            role: "user",
            content: `Evaluate production risks for this screenplay:\n\n${sceneSummaries}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "evaluate_production_risk",
              description: "Evaluate production risk factors for a screenplay",
              parameters: {
                type: "object",
                properties: {
                  overall_risk_score: { type: "number", description: "Overall production risk 1-10" },
                  risk_factors: { type: "array", items: { type: "string" }, description: "List of specific risk factors" },
                  hidden_cost_drivers: { type: "array", items: { type: "string" }, description: "Hidden costs not obvious from the script" },
                  schedule_complexity_score: { type: "number", description: "Schedule complexity 1-10" },
                  vfx_dependency_score: { type: "number", description: "VFX dependency level 1-10" },
                  crowd_management_risk: { type: "number", description: "Crowd/extras management risk 1-10" },
                  weather_dependency_risk: { type: "number", description: "Weather dependency risk 1-10" },
                  star_scheduling_risk: { type: "number", description: "Star scheduling conflict risk 1-10" },
                },
                required: ["overall_risk_score", "risk_factors", "hidden_cost_drivers", "schedule_complexity_score", "vfx_dependency_score", "crowd_management_risk", "weather_dependency_risk", "star_scheduling_risk"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "evaluate_production_risk" } },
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
    console.error("production-risk-advisor error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
