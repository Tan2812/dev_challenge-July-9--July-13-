/**
 * Chat models (especially smaller ones) very often wrap JSON in markdown
 * fences (```json ... ```) or add a sentence before/after it, even when told
 * not to. This pulls the actual JSON object out of that noise instead of
 * assuming the response is clean.
 */
function extractJSON(text) {
  let cleaned = text.trim();

  // Strip ```json ... ``` or ``` ... ``` fences if present.
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fall back to grabbing everything between the first { and the last }
    // in case the model added a sentence before/after the JSON.
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) {
      throw new Error("No JSON object found in AI response");
    }
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

/**
 * Calls our backend instead of Google directly.
 */
async function callAI(promptText, jsonMode = false, maxTokens) {
  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
  const response = await fetch(`${API_BASE}/api/ai`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      prompt: promptText,
      jsonMode,
      maxTokens
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const message = error.detail ? `${error.error} (${error.detail})` : error.error || "Backend request failed";
    throw new Error(message);
  }

  const data = await response.json();

  const contentText = data.answer;

  if (!contentText) {
    throw new Error("No content received");
  }

  if (!jsonMode) return contentText;

  try {
    return extractJSON(contentText);
  } catch (err) {
    // Log the raw response so it's visible in devtools exactly what the
    // model actually sent back — invaluable for telling "model refused to
    // give JSON" apart from "network/rate-limit failure".
    console.error("Could not parse JSON from AI response. Raw response was:", contentText);
    throw new Error("AI response wasn't valid JSON: " + err.message);
  }
}

/**
 * Generate a dynamic roadmap using Gemini AI based on the target date.
 */
export async function generateRoadmap(passion) {
  const { name, category, dream, why, targetDate } = passion;

  // Calculate difference in months between current time and targetDate
  let monthsCount = 3;
  if (targetDate) {
    const current = new Date();
    const target = new Date(targetDate);
    const diffYears = target.getFullYear() - current.getFullYear();
    const diffMonths = target.getMonth() - current.getMonth();
    const calculatedMonths = (diffYears * 12) + diffMonths;

    // Clamp the roadmap duration between 2 and 12 months to ensure high-quality 
    // detailed milestones without exceeding API token output limits.
    monthsCount = Math.max(2, Math.min(12, calculatedMonths));
  }

  

  const systemPrompt = `You are a warm, inspiring AI Passion Coach. Create a structured ${monthsCount}-month roadmap for a user who is passionate about "${name}" (Category: "${category}").
Their dream is: "${dream}".
Why they care: "${why}".

Provide your response in JSON format. Respond with the raw JSON object only — no markdown code fences (no \`\`\`), no explanation before or after it. The response must EXACTLY match the following schema:
{
  "months": [
    {
      "month": "Month 1: [Focus Title]",
      "milestones": [
        {
          "title": "[Short milestone title]",
          "description": "[1-sentence encouraging description]"
        }
      ]
    }
  ]
}

Please provide exactly ${monthsCount} months, with 3-4 milestones per month. Make them feel personal, highly encouraging, and directly tied to their dream.

Important: the "months" array must contain EXACTLY ${monthsCount} entries — not fewer, not more. Do not stop early or summarize remaining months; write every one of the ${monthsCount} months out in full.`;

  // Roughly budget ~180 tokens per month (title + 3-4 milestones with
  // descriptions) plus headroom, so longer roadmaps don't get cut off
  // mid-JSON. This is what was silently causing longer target dates to
  // fail and fall back to the offline roadmap.
  const tokenBudget = Math.min(8000, 500 + monthsCount * 350);

  try {
    const result = await callAI(systemPrompt, true, tokenBudget);
    if (!result?.months || result.months.length !== monthsCount) {
      console.warn(
        `AI returned ${result?.months?.length ?? 0} months but ${monthsCount} were requested (target date: ${targetDate}).`
      );
    }
    return result;
  } catch (error) {
    // Backend AI call failed (rate-limited, out of credits, model unavailable,
    // or bad JSON from the model). Rather than breaking the UI, fall back to
    // a locally generated roadmap so the app still works end-to-end.
    console.warn("AI roadmap unavailable, using offline roadmap instead:", error.message);
    return { ...getMockRoadmap(name, category, dream, monthsCount), _offline: true };
  }
}

/**
 * Generate a weekly reflection using Gemini AI.
 */
export async function generateReflection(passion, checkIn) {
  const { name, dream} = passion;
  const { mood, accomplishments, challenges } = checkIn;

 
  const promptText = `You are a warm, highly empathetic AI Passion Coach.
A user tracking their passion for "${name}" (Dream: "${dream}") just completed a weekly check-in.
Here are the details:
- Mood: ${getMoodText(mood)} (Scale: 1-5, where 5 is happiest)
- What they accomplished: "${accomplishments}"
- What challenges they faced: "${challenges}"

Write a short, inspiring weekly reflection (2-3 sentences max) that:
1. Validates their mood and achievements.
2. Offers a brief word of encouragement or advice regarding their challenges.
3. Reminds them of why their dream matters.
Keep it personal, uplifting, and direct (use "you"). Avoid generic platitudes.`;

  try {
    return await callAI(promptText);
  } catch (error) {
    console.warn("AI reflection unavailable, using offline reflection instead:", error.message);
    return getMockReflection(name, dream, mood, accomplishments, challenges);
  }
}

/**
 * Generate Voice Narration via ElevenLabs or fallback to Web Speech Synthesis.
 */
export async function generateVoiceStory(passion, completedCount, totalCount, streak, recentReflection, apiKey, voiceId = "21m00Tcm4TlvDq8ikWAM") {
  const text = `Hello. Let us take a moment to look back at your journey with ${passion.name}. Your dream is to ${passion.dream}. Over the past weeks, you have shown incredible commitment, achieving a current streak of ${streak} days, and completing ${completedCount} out of ${totalCount} milestones on your roadmap. ${recentReflection ? `Recently, you reflected: "${recentReflection}"` : ""} Every single step you take is writing your growth story. Keep moving forward, because you are becoming exactly who you dream of being.`;

  if (!apiKey) {
    // If no ElevenLabs key, we will return the text and let the UI use Web Speech API
    return { text, audioUrl: null };
  }

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': apiKey
      },
      body: JSON.stringify({
        text: text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75
        }
      })
    });

    if (!response.ok) {
      throw new Error(`ElevenLabs error: ${response.status}`);
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    return { text, audioUrl };
  } catch (error) {
    console.error("ElevenLabs API failed, falling back to speech synthesis:", error);
    return { text, audioUrl: null, error: error.message };
  }
}

// Helpers & Mock Generators

function getMoodText(mood) {
  const moods = { 1: "Struggling/Low", 2: "Tired/Neutral", 3: "Steady/Ok", 4: "Happy/Good", 5: "Inspired/Amazing" };
  return moods[mood] || "Steady";
}

function getMockReflection(name, dream, mood, accomplishments, challenges) {
  const moodEmoji = ["😟", "😐", "🙂", "😊", "🔥"][mood - 1] || "🙂";
  return `This week, your passion for ${name} shone through. ${moodEmoji} Reflecting on your accomplishments: "${accomplishments || 'Working steadily toward your milestones'}". Even though you faced challenges with "${challenges || 'staying consistent'}", remember that every obstacle is a stepping stone. Your dream to ${dream} is worth the effort—each small win counts.`;
}

function getMockRoadmap(name, category, dream, monthsCount = 3) {
  const cat = category.toLowerCase();

  let pool = [];

  if (cat.includes("code") || cat.includes("program") || cat.includes("tech")) {
    pool = [
      {
        month: "Month 1: Establishing the Fundamentals",
        milestones: [
          { title: "Command Line & Git Basics", description: "Learn how to navigate your filesystem and save your progress with version control." },
          { title: "HTML5 & CSS3 Architecture", description: "Design responsive page layouts and dive deep into Flexbox and CSS Grid." },
          { title: "Create Your First Repository", description: "Push your very first project code live to GitHub to build your portfolio." }
        ]
      },
      {
        month: "Month 2: Core Programming Syntax",
        milestones: [
          { title: "JS Variables & Loops", description: "Learn the absolute basics of logic, loops, conditional statements, and variables." },
          { title: "Arrays & Objects Manipulation", description: "Master organizing data structured in collections and nested properties." },
          { title: "Solve 5 Algorithms Challenges", description: "Improve your puzzle-solving skills with simple algorithmic practices." }
        ]
      },
      {
        month: "Month 3: JavaScript Mastery & Dynamic UI",
        milestones: [
          { title: "JS DOM Manipulation", description: "Learn how to select elements, modify attributes, and make pages interactive." },
          { title: "Fetch API & Async/Await", description: "Connect your applications to live external REST APIs and handle data flow." },
          { title: "Build an Interactive Mini-App", description: "Apply your skills to build a functional app like a weather station or task organizer." }
        ]
      },
      {
        month: "Month 4: Modern Frameworks (React)",
        milestones: [
          { title: "React Components & Props", description: "Master components composition, properties, and writing modular React structures." },
          { title: "React State & Hooks", description: "Dive into useState, useEffect, and how data moves across React applications." },
          { title: "Manage Complex Application State", description: "Practice handling multi-component state architectures without glitches." }
        ]
      },
      {
        month: "Month 5: Advanced Engineering Patterns",
        milestones: [
          { title: "Global Context API Setup", description: "Learn to handle login or global settings state across the app seamlessly." },
          { title: "Writing Integration Unit Tests", description: "Test core utility libraries or component renders for absolute robustness." },
          { title: "Refactor Code for Speed", description: "Optimize bundle size, code split components, and ensure high lighthouse performance." }
        ]
      },
      {
        month: "Month 6: Database Integration (SQL/NoSQL)",
        milestones: [
          { title: "Schema Design & Layouts", description: "Model data tables, connections, indexes, and primary keys for integrity." },
          { title: "Writing Core CRUD Operations", description: "Create, read, update, and delete entries inside databases safely." },
          { title: "Database Query Optimizations", description: "Practice profiling database queries to eliminate bottlenecks." }
        ]
      },
      {
        month: "Month 7: Backend Server & REST APIs",
        milestones: [
          { title: "Express Server Architecture", description: "Initialize node servers, listen to port requests, and route paths." },
          { title: "Writing API Middleware", description: "Verify auth headers, catch runtime request errors, and log active logs." },
          { title: "User Signup & Cryptography", description: "Encrypt credentials using bcrypt, save records, and issue web tokens." }
        ]
      },
      {
        month: "Month 8: Full Stack Systems Integration",
        milestones: [
          { title: "CORS Config & Cookie Sharing", description: "Securely share request details between cross-origin client domains." },
          { title: "End-to-End Dynamic CRUD", description: "Connect React forms to submit data directly to backend databases." },
          { title: "Validation Schemas (Yup/Zod)", description: "Implement strict verification limits on both frontend and server layers." }
        ]
      },
      {
        month: "Month 9: Automated Testing",
        milestones: [
          { title: "Jest Unit Test Suite", description: "Write component and API unit tests with mock handlers." },
          { title: "Cypress End-to-End Tests", description: "Automate user workflows: signing up, loading states, and form inputs." },
          { title: "Continuous Integration Workflow", description: "Connect tests to GitHub Actions to prevent broken merges." }
        ]
      },
      {
        month: "Month 10: Performance & Scaling",
        milestones: [
          { title: "Asset Optimization & CDN", description: "Configure cache controls, compress images, and store static logs." },
          { title: "Server-side Render (Next.js)", description: "Implement SEO meta tags rendering and dynamic routes server side." },
          { title: "Load Testing Frameworks", description: "Simulate concurrent hits to test response boundaries." }
        ]
      },
      {
        month: "Month 11: Production Deployment",
        milestones: [
          { title: "Production Build Verifications", description: "Audit bundle sizes, eliminate console statements, and solve lints." },
          { title: "Docker Container Setup", description: "Bundle dependencies into isolated containers for uniform server runs." },
          { title: "Custom Domains & HTTPS", description: "Map URLs to cloud endpoints, setup certificates, and enable redirects." }
        ]
      },
      {
        month: "Month 12: Showcase & Celebrate Launch",
        milestones: [
          { title: "Build Optimization & Vercel", description: "Run build commands, verify files build successfully, and deploy live on Vercel." },
          { title: "Publish Showcase Repository", description: "Format a clean README.md with detailed features and screenshots on GitHub." },
          { title: "Celebrate First Project Release", description: "Share your live application with peers, collect feedback, and log your milestone success." }
        ]
      }
    ];
  } else if (cat.includes("photograph") || cat.includes("camera") || cat.includes("art")) {
    pool = [
      {
        month: "Month 1: Finding Your Eye",
        milestones: [
          { title: "Mastering Manual Mode", description: "Understand the exposure triangle: aperture, shutter speed, and ISO." },
          { title: "Rule of Thirds & Composition", description: "Practice dynamic layouts, framing, and leading lines to direct eyes." },
          { title: "Golden Hour Photo Walk", description: "Take 50 photos during the warm, soft golden hour to practice manual exposure." }
        ]
      },
      {
        month: "Month 2: Lighting & Studio Basics",
        milestones: [
          { title: "Understand Light Quality", description: "Learn the differences between hard and soft light, and ambient fill light." },
          { title: "Practice Low Light Photography", description: "Control noise, use tripods, and capture long exposure shots without blur." },
          { title: "Experiment with Shadows & Highlights", description: "Direct contrasts to emphasize depth and isolate target subjects." }
        ]
      },
      {
        month: "Month 3: Visual Storytelling & Editing",
        milestones: [
          { title: "Lightroom or Raw Editor Basics", description: "Learn basic color correction, highlights/shadows recovery, and contrast." },
          { title: "Developing a Consistent Style", description: "Create or tweak editing presets that represent your aesthetic signature." },
          { title: "A Day in the Life Series", description: "Shoot and edit a 5-photo visual essay capturing a single story or character." }
        ]
      },
      {
        month: "Month 4: Post-Processing & Presets",
        milestones: [
          { title: "Advanced Color Grading", description: "Manipulate color wheels, saturation levels, and luminance details for mood." },
          { title: "Remove Distractions in Editing", description: "Use healing brushes, spot removals, and crops to clean up frames." },
          { title: "Export and Print Calibration", description: "Calibrate resolutions and color profiles for digital grids and prints." }
        ]
      },
      {
        month: "Month 5: Portraiture & Landscape Specialization",
        milestones: [
          { title: "Directing & Posing Subjects", description: "Learn how to communicate with people to capture candid, natural expressions." },
          { title: "Chasing Natural Vistas", description: "Travel to local reserves or outlooks to capture expansive horizons." },
          { title: "Create a Mini-Series Collection", description: "Shoot a set of 8 photos focusing on a single, narrow visual concept." }
        ]
      },
      {
        month: "Month 6: Macro Photography Basics",
        milestones: [
          { title: "Macro Lens Settings & Focus", description: "Understand razor-thin depth of field and manual focus calibrations." },
          { title: "Focus Stacking Techniques", description: "Take multiple overlapping frames to compile a fully sharp close-up photo." },
          { title: "Explore Texture and Details", description: "Shoot patterns on leaves, fabric, water droplets, or minor objects." }
        ]
      },
      {
        month: "Month 7: Action & Sports Speed Capture",
        milestones: [
          { title: "Burst Modes & Shutter Ratios", description: "Select high-speed frame triggers and calibrate ISO values for sports." },
          { title: "Continuous Focus Tracking", description: "Practice locking focus onto rapidly moving targets in real time." },
          { title: "Freeze Frame vs Motion Blur", description: "Create dynamic movement trails using intentional camera panning." }
        ]
      },
      {
        month: "Month 8: Advanced Studio Flash",
        milestones: [
          { title: "Off-Camera Lighting Strobes", description: "Sync flash triggers and place light sources at dynamic angles." },
          { title: "Light Modifiers & Diffusers", description: "Compare softboxes, umbrellas, snoots, and reflectives in portraits." },
          { title: "Studio Lighting Schemes", description: "Learn standard patterns: Rembrandt, butterfly, rim, and key-fill lights." }
        ]
      },
      {
        month: "Month 9: Drone & Landscape Compositions",
        milestones: [
          { title: "Acrobatic Flight Controls", description: "Complete safety clearances and learn drone camera gimbal controls." },
          { title: "Elevated Visual Perspectives", description: "Capture top-down shapes, textures, and lines in topography." },
          { title: "HDR Landscape Merges", description: "Shoot multi-exposure shots and merge them for dynamic range highlights." }
        ]
      },
      {
        month: "Month 10: Fine Art Prints",
        milestones: [
          { title: "Soft Proofing Profiles", description: "Calibrate monitor color hues to match printer ink specifications." },
          { title: "Fine Art Paper Selections", description: "Analyze differences between matte, glossy, and textured cotton stocks." },
          { title: "Mounting and Framing Prints", description: "Prepare physical frames and margins for gallery hanging layouts." }
        ]
      },
      {
        month: "Month 11: Portfolio Curation",
        milestones: [
          { title: "Strict Selection Audit", description: "Filter your entire archive down to your top 15 absolute best creations." },
          { title: "Consistent Color Narrative", description: "Sequence shots so that tones flow harmoniously across the series." },
          { title: "Write Artist Mission Statement", description: "Write a short profile explaining the themes and motivation behind your work." }
        ]
      },
      {
        month: "Month 12: Gallery Exhibition & Launch",
        milestones: [
          { title: "Curation & Selection", description: "Filter your work down to your top 10 absolute best photos." },
          { title: "Setting up a Portfolio Site", description: "Publish your curated photos on a clean, minimal portfolio site." },
          { title: "Submit to a Local Gallery/Contest", description: "Take the bold step of submitting your best shot to a photo community or contest." }
        ]
      }
    ];
  } else {
    pool = [
      {
        month: "Month 1: Laying the Foundations",
        milestones: [
          { title: "Acquire the Right Tools", description: "Gather the essential materials, gear, or setups needed for your journey." },
          { title: "Daily Habit Setup", description: "Dedicate 20 minutes a day to practicing core concepts without distractions." },
          { title: "Basic Skill Audit", description: "Evaluate your starting point and identify your strongest and weakest areas." }
        ]
      },
      {
        month: "Month 2: Essential Techniques",
        milestones: [
          { title: "Practice Basic Drills Daily", description: "Train simple muscle memories or concepts repeatedly to establish control." },
          { title: "Identify Inspirational Guides", description: "Find 3 reference creators or mentors whose styles you want to replicate." },
          { title: "Log First Small Success", description: "Record a basic output (a sketch, a clean code run, or a single exercise done)." }
        ]
      },
      {
        month: "Month 3: Consistent Practice & Challenge",
        milestones: [
          { title: "Intermediate Technique Drills", description: "Push beyond the basics by practicing more difficult patterns." },
          { title: "Draft/Create First Mock Project", description: "Attempt a small, self-contained project that puts your skills to the test." },
          { title: "Seek External Feedback", description: "Share your early work with a peer, mentor, or online group for constructive critiques." }
        ]
      },
      {
        month: "Month 4: Developing Fluency",
        milestones: [
          { title: "Perform Under Pressure", description: "Try to complete your tasks inside a set timer or without referring to references." },
          { title: "Expand Skill Boundaries", description: "Introduce a new sub-skill or variation to expand your operational envelope." },
          { title: "Refine Weakest Areas", description: "Address specific items noted in your critiques or feedback audits." }
        ]
      },
      {
        month: "Month 5: Complex Integration",
        milestones: [
          { title: "Draft a Large Scale Blueprint", description: "Draw up the plans or outline for your final capstone challenge." },
          { title: "Build Out Core Subsections", description: "Construct the major pieces of your project step-by-step." },
          { title: "Review Quality Benchmarks", description: "Audit details against professional industry templates or references." }
        ]
      },
      {
        month: "Month 6: Skill Deepening & Specialization",
        milestones: [
          { title: "Explore Advanced Textures", description: "Introduce intricate details or nuanced adjustments to your basic workflows." },
          { title: "Create Side Projects", description: "Work on parallel, smaller tasks to apply intermediate concepts." },
          { title: "Audit Weak Skills", description: "Identify elements slowing your production and focus exercises on them." }
        ]
      },
      {
        month: "Month 7: Practical Project Simulations",
        milestones: [
          { title: "Replicate Professional Tasks", description: "Try to copy a high-quality finished reference product from scratch." },
          { title: "Solve Multi-Step Scenarios", description: "Complete tasks that involve multiple skill elements layered together." },
          { title: "Track Workflow Obstacles", description: "Document where you hesitate or struggle to streamline your flow." }
        ]
      },
      {
        month: "Month 8: Peer Collaboration & Review",
        milestones: [
          { title: "Join Community Workspaces", description: "Share work-in-progress drafts inside specialized hobbyist groups." },
          { title: "Engage in Critique Exchanges", description: "Audit other creators' projects and receive detailed feedback on yours." },
          { title: "Incorporate Suggestions", description: "Redo elements based on community guidelines and advice." }
        ]
      },
      {
        month: "Month 9: Workflow Optimization",
        milestones: [
          { title: "Develop Custom Templates", description: "Prepare boilerplate code, canvas grids, or preset configurations." },
          { title: "Automate Repetitive Loops", description: "Set up macro hotkeys or automations to bypass simple tasks." },
          { title: "Perform Speed Runs", description: "Practice completing basic configurations inside tight time slots." }
        ]
      },
      {
        month: "Month 10: Defining Niche & Personal Style",
        milestones: [
          { title: "Style Audit Analysis", description: "Examine past success items to find your recurring aesthetic traits." },
          { title: "Isolate Niche Specialty", description: "Focus your skills on a narrow sub-genre where you feel most creative." },
          { title: "Build Out Core Signature Set", description: "Compose 3 projects that represent your signature style perfectly." }
        ]
      },
      {
        month: "Month 11: Production Quality Audits",
        milestones: [
          { title: "Verify Finish Details", description: "Check output files or physical artifacts against industry standards." },
          { title: "Eliminate Edge Case Glitches", description: "Review and fix minor anomalies in margins, layout, or syntax." },
          { title: "Prepare Presentations Details", description: "Write summary descriptions, title pages, or user guide sheets." }
        ]
      },
      {
        month: "Month 12: Showcase & Celebrate",
        milestones: [
          { title: "Complex Application", description: "Synthesize everything you have learned into a larger, comprehensive piece of work." },
          { title: "Refinement & Polish", description: "Dedicate time specifically to editing, refining, and polishing details." },
          { title: "Celebrate & Share", description: "Display your progress to others and write a summary of how far you've come." }
        ]
      }
    ];
  }

  // Construct dynamic roadmap based on N = monthsCount
  const selectedMonths = [];
  for (let i = 0; i < monthsCount - 1; i++) {
    selectedMonths.push(pool[i]);
  }
  // Modify the month title of the final month in the pool to represent monthsCount
  const finalMonthTemplate = pool[11];
  const finalMonthObj = {
    ...finalMonthTemplate,
    month: finalMonthTemplate.month.replace("Month 12", `Month ${monthsCount}`)
  };
  selectedMonths.push(finalMonthObj);

  return {
    months: selectedMonths
  };
}