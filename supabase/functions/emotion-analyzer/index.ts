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
      `Scene ${s.scene_number}: ${s.location} (${s.time_of_day}) - ${s.description}`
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
            content: `You are a cinematic emotion analyst and audience psychology expert. Analyze each scene's emotional content with advanced modeling. For each scene provide:
- Core emotion scores (joy, sadness, anger, fear, surprise, tension) on 0-10
- Overall intensity
- The single dominant emotion name
- Emotional shift from the previous scene (-5 to +5, first scene is 0)
- Audience engagement probability (0-100): likelihood the audience stays captivated
- Pacing score (1-10): how well the scene contributes to narrative pacing

Use the extract_emotions tool.`,
          },
          {
            role: "user",
            content: `Analyze emotions with audience psychology modeling for each scene:\n\n${sceneSummaries}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "extract_emotions",
              description: "Extract advanced emotion scores with audience modeling for each scene",
              parameters: {
                type: "object",
                properties: {
                  emotions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        scene_number: { type: "number" },
                        joy: { type: "number", description: "0-10" },
                        sadness: { type: "number", description: "0-10" },
                        anger: { type: "number", description: "0-10" },
                        fear: { type: "number", description: "0-10" },
                        surprise: { type: "number", description: "0-10" },
                        tension: { type: "number", description: "0-10" },
                        overall_intensity: { type: "number", description: "0-10" },
                        dominant_emotion: { type: "string", description: "Single dominant emotion name" },
                        emotional_shift_from_previous: { type: "number", description: "-5 to +5, first scene is 0" },
                        audience_engagement_probability: { type: "number", description: "0-100 likelihood audience stays captivated" },
                        pacing_score: { type: "number", description: "1-10 pacing contribution" },
                      },
                      required: ["scene_number", "joy", "sadness", "anger", "fear", "surprise", "tension", "overall_intensity", "dominant_emotion", "emotional_shift_from_previous", "audience_engagement_probability", "pacing_score"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["emotions"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "extract_emotions" } },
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

    return new Response(JSON.stringify({ emotions: [] }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("emotion-analyzer error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
