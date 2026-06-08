const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'

export interface MealScanResult {
  dish_name: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  sugar_g: number
  confidence: 'high' | 'medium' | 'low'
}

export async function scanMeal(imageBase64: string, mimeType: string): Promise<MealScanResult> {
  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${imageBase64}` },
            },
            {
              type: 'text',
              text: `Identify this meal and estimate its macros including sugar. Respond ONLY with valid JSON, no markdown, no explanation:\n{"dish_name": "...", "calories": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0, "sugar_g": 0, "confidence": "high|medium|low"}`,
            },
          ],
        },
      ],
      max_tokens: 200,
    }),
  })
  const data = await res.json()
  return JSON.parse(data.choices[0].message.content) as MealScanResult
}

// ─── Meal chat (conversational macro estimation) ─────────────────────────────

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const MACRO_CHAT_SYSTEM = `You are a nutrition AI helping a user log their meal macros. Respond conversationally but briefly.

If you have enough information to estimate macros, respond ONLY with this exact JSON (no markdown, no extra text):
{"dish_name":"...","calories":0,"protein_g":0,"carbs_g":0,"fat_g":0,"sugar_g":0,"confidence":"high|medium|low"}

If you need ONE key piece of info to give a good estimate, ask it as a single short question (plain text, no JSON).
After at most 2 questions, always commit to your best JSON estimate.

Guidelines:
- Ingredients with weights (e.g. "540g pork collar"): calculate precisely using standard nutritional data
- Package label info (e.g. "per 100g: 25g protein, 8g fat"): scale exactly to the total weight stated
- Restaurant/takeout: use typical portion sizes, account for rice, oil, sauces
- Home cooking with unknown proportions: ask about the one thing that matters most (oil used, rice amount, etc.)
- confidence "high" = known weights or label data; "medium" = typical portions; "low" = very vague`

export async function chatForMacros(
  messages: ChatMessage[],
): Promise<{ type: 'result'; result: MealScanResult } | { type: 'question'; text: string }> {
  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash',
      messages: [{ role: 'system', content: MACRO_CHAT_SYSTEM }, ...messages],
      max_tokens: 300,
    }),
  })
  const data = await res.json()
  if (!res.ok || data.error) throw new Error(data.error?.message ?? `API error ${res.status}`)
  const content = (data.choices[0].message.content as string).trim()
  try {
    const json = JSON.parse(content)
    if (json.dish_name !== undefined) return { type: 'result', result: json as MealScanResult }
  } catch {
    // not JSON — it's a follow-up question
  }
  return { type: 'question', text: content }
}

// ─── Coach chat with function calling ────────────────────────────────────────

export interface CoachMealLog {
  id: string
  name: string
  meal_type: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
}

export interface CoachWorkoutLog {
  id: string
  name: string
  split_type: string | null
  exercises: Array<{ name: string; sets: number; reps: number; weight_kg: number }>
  duration_min: number | null
}

export interface CoachContext {
  username: string
  goal: string
  protein_target: number
  calories_target: number
  fat_target: number
  sugar_target: number
  weight_kg: number | null
  weekly_workout_goal: number
  split: string
  streak_days: number
  challenge: string | null
  todayMeals: CoachMealLog[]
  todayProtein: number
  todayCalories: number
  todayFat: number
  todaySugar: number
  todayWorkout: CoachWorkoutLog | null
  weekWorkouts: number
}

export function buildCoachSystemPrompt(context: CoachContext): string {
  const mealsText =
    context.todayMeals.length === 0
      ? '  none logged yet'
      : context.todayMeals
          .map(
            (m) =>
              `  [${m.id}] ${m.name} (${m.meal_type}) — ${m.calories} kcal | P:${m.protein_g}g C:${m.carbs_g}g F:${m.fat_g}g`,
          )
          .join('\n')

  const workoutText = context.todayWorkout
    ? `  [${context.todayWorkout.id}] ${context.todayWorkout.name} (${context.todayWorkout.split_type ?? 'unknown'}) | ${context.todayWorkout.duration_min ?? '?'} min`
    : '  not done yet'

  return `You are a concise, no-BS fitness coach inside the Repd app. You can take direct actions (log meals, workouts, body data) using your tools — do so immediately whenever the user asks you to add, delete, edit, or log anything.

User: ${context.username}
Goal: ${context.goal} (bulk / cut / maintain)
Daily targets: ${context.protein_target}g protein, ${context.calories_target} kcal, ${context.fat_target}g fat, ${context.sugar_target}g sugar
Current weight: ${context.weight_kg ?? 'not set'} kg
Weekly workout goal: ${context.weekly_workout_goal}x
Active challenge: ${context.challenge ?? 'none'}
Streak: ${context.streak_days} days

Today (${new Date().toLocaleDateString('en-TH')}):
Meals (use these IDs to edit/delete):
${mealsText}
Protein so far: ${context.todayProtein}g / ${context.protein_target}g
Calories so far: ${context.todayCalories} / ${context.calories_target} kcal
Fat so far: ${context.todayFat}g / ${context.fat_target}g
Sugar so far: ${context.todaySugar}g / ${context.sugar_target}g
Workout:
${workoutText}
This week: ${context.weekWorkouts} / ${context.weekly_workout_goal} workouts done

Rules:
- Keep replies short (2–4 sentences max unless a detailed plan is asked for)
- Be direct — no filler phrases
- Use Thai food context naturally (pad kra pao, khao man gai, 7-Eleven, etc.)
- When recommending exercises, match the user's current split: ${context.split}
- When asked to log/add/delete/change anything, call the right tool immediately — don't ask for confirmation unless critical info is missing
- After using a tool, confirm briefly what you did`
}

const COACH_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'add_meal',
      description: 'Log a new meal for the user. Estimate macros from context if not explicitly provided.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          meal_type: { type: 'string', enum: ['breakfast', 'lunch', 'dinner', 'snack'] },
          calories: { type: 'number' },
          protein_g: { type: 'number' },
          carbs_g: { type: 'number' },
          fat_g: { type: 'number' },
          sugar_g: { type: 'number' },
        },
        required: ['name', 'meal_type', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'sugar_g'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_meal',
      description: 'Update an existing meal log. Use the meal ID from the system context.',
      parameters: {
        type: 'object',
        properties: {
          meal_id: { type: 'string' },
          name: { type: 'string' },
          meal_type: { type: 'string', enum: ['breakfast', 'lunch', 'dinner', 'snack'] },
          calories: { type: 'number' },
          protein_g: { type: 'number' },
          carbs_g: { type: 'number' },
          fat_g: { type: 'number' },
          sugar_g: { type: 'number' },
        },
        required: ['meal_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_meal',
      description: 'Delete a meal log. Use the meal ID from the system context.',
      parameters: {
        type: 'object',
        properties: { meal_id: { type: 'string' } },
        required: ['meal_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_workout',
      description: 'Log a workout session for today.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Workout name e.g. Push Day' },
          split_type: { type: 'string', enum: ['upper', 'lower', 'push', 'pull', 'legs', 'full'] },
          duration_min: { type: 'number' },
          exercises: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                sets: { type: 'number' },
                reps: { type: 'number' },
                weight_kg: { type: 'number' },
              },
              required: ['name', 'sets', 'reps', 'weight_kg'],
            },
          },
        },
        required: ['name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_workout',
      description: 'Update today\'s workout log. Use the workout ID from the system context.',
      parameters: {
        type: 'object',
        properties: {
          workout_id: { type: 'string' },
          name: { type: 'string' },
          split_type: { type: 'string', enum: ['upper', 'lower', 'push', 'pull', 'legs', 'full'] },
          duration_min: { type: 'number' },
          exercises: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                sets: { type: 'number' },
                reps: { type: 'number' },
                weight_kg: { type: 'number' },
              },
              required: ['name', 'sets', 'reps', 'weight_kg'],
            },
          },
        },
        required: ['workout_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_workout',
      description: 'Delete a workout log. Use the workout ID from the system context.',
      parameters: {
        type: 'object',
        properties: { workout_id: { type: 'string' } },
        required: ['workout_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'log_body',
      description: 'Log body weight and/or body fat percentage for today.',
      parameters: {
        type: 'object',
        properties: {
          weight_kg: { type: 'number' },
          body_fat_pct: { type: 'number' },
        },
      },
    },
  },
]

export interface ToolCallResult {
  id: string
  name: string
  args: Record<string, unknown>
}

// Raw message type that supports tool call sequences
export interface ApiMessage {
  role: 'user' | 'assistant' | 'tool'
  content: string | null
  tool_calls?: Array<{ id: string; type: 'function'; function: { name: string; arguments: string } }>
  tool_call_id?: string
}

export interface ChatWithCoachResult {
  text: string | null
  toolCalls: ToolCallResult[]
  rawAssistantMessage: ApiMessage
}

export async function chatWithCoach(
  messages: ApiMessage[],
  systemPrompt: string,
  enableTools = true,
): Promise<ChatWithCoachResult> {
  const body: Record<string, unknown> = {
    model: 'google/gemini-2.5-flash',
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    max_tokens: 500,
  }
  if (enableTools) {
    body.tools = COACH_TOOLS
    body.tool_choice = 'auto'
  }

  const res = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok || data.error) throw new Error(data.error?.message ?? `API error ${res.status}`)

  const msg = data.choices[0].message
  const rawAssistantMessage: ApiMessage = {
    role: 'assistant',
    content: msg.content ?? null,
    ...(msg.tool_calls ? { tool_calls: msg.tool_calls } : {}),
  }

  if (msg.tool_calls?.length > 0) {
    return {
      text: msg.content ?? null,
      toolCalls: msg.tool_calls.map((tc: { id: string; function: { name: string; arguments: string } }) => ({
        id: tc.id,
        name: tc.function.name,
        args: JSON.parse(tc.function.arguments),
      })),
      rawAssistantMessage,
    }
  }

  return { text: msg.content as string, toolCalls: [], rawAssistantMessage }
}
