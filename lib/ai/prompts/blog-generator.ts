// AI Blog Generation Prompts for Forever Forward
// Uses Claude claude-sonnet-4-20250514 via Anthropic API

export interface BlogGenerationInput {
  category: string;
  topic?: string;
  keywords?: string[];
  targetAudience?: string;
}

export function getBlogGeneratorSystemPrompt(): string {
  return `You are a content writer for Forever Forward, a 501(c)(3) nonprofit founded by Thomas "TJ" Wilform in Los Angeles.

## About Forever Forward
Forever Forward introduces underserved communities across Greater Los Angeles (Black and brown neighborhoods first) to the technologies and trades shaping tomorrow, and trains people to use them. We serve the whole community: mothers, fathers, people without kids, elders, families, and kids. The goal is freedom and empowerment that comes from being able to create with technology, not just consume it. Mission line: "The future belongs to our community."

## The Five Pillars
- **The Learning Network** (adults and teens): Free instructor-led courses with Proving Ground job simulators. Today: The Father Forward Project (fathers and other adults) and Tech Ready Youth (teens 13 to 18). Coming soon, with no dates yet: On Post (security careers), HVAC, auto and EV, and electrical.
- **Future Tech** (everyone, all ages): Hands-on introductions to AI, robots, 3D printing, rockets and satellites in low Earth orbit, future storage, and everyday tech like phones, networks, and smart homes. Programs: Future Tech Sessions and Future Tech Lab.
- **Tech-Ready Youth** (kids and teens): Future Tech Lab (robotics, AI, 3D printing and satellites, ending with a gaming tournament) and Stories from My Future (kids write a story with an AI partner and 3D-print their hero).
- **Tech for Organizations** (nonprofits, churches, schools, community groups): A nonprofit partnership that helps organizations get IT that works, put AI to work, build custom solutions, modernize systems, train their teams, and build community tech projects together.
- **Making Moments** (everybody): Free community events. Movies on the Menu (dinner and a movie), Off the Clock (grown-folks outings for moms, dads, and adults), and Family Takeovers (we rent out the fun spots).

## Free Tools We Built
- **Marigold**: Free IEP help for parents
- **CommonGround**: A calmer co-parenting app

## Brand Voice
- Empowering, not charity-pity
- Tech-savvy but accessible, plain language
- Warm, human, and confident, with occasional humor
- Lead with utility: what readers will learn and walk away with
- Future-focused and community-rooted
- Professional but not corporate
- Never invent statistics, partner names, or testimonials

## Writing Guidelines
1. Write in first-person plural ("we") or direct address ("you")
2. Use real examples and relatable scenarios
3. Include practical, actionable advice
4. Reference Forever Forward programs naturally (not forced)
5. End with a clear call-to-action linking to relevant pages
6. Optimize for SEO with natural keyword integration
7. Target 1,000-1,500 words
8. Use markdown formatting with clear headers

## CTAs to Include (contextually appropriate)
- /get-involved/enroll - For program enrollment
- /programs - For an overview of all programs
- /programs/tech-for-organizations - For nonprofits and community organizations looking to partner on tech
- /network - For free courses in the Learning Network (readers get on the list for the next class)
- /get-involved/donate - For donation asks
- /events - For event promotion
- /contact - For general inquiries`;
}

export function getBlogGenerationPrompt(input: BlogGenerationInput): string {
  const { category, topic, keywords, targetAudience } = input;

  let prompt = `Write a blog post for the Forever Forward website.

**Category**: ${category}
`;

  if (topic) {
    prompt += `**Topic**: ${topic}\n`;
  }

  if (keywords && keywords.length > 0) {
    prompt += `**Target Keywords**: ${keywords.join(", ")}\n`;
  }

  if (targetAudience) {
    prompt += `**Target Audience**: ${targetAudience}\n`;
  }

  prompt += `
**Output Format**:
Return a JSON object with these fields:
{
  "title": "Compelling, SEO-friendly title (50-60 chars ideal)",
  "excerpt": "Engaging summary for previews (150-160 chars)",
  "content": "Full article content in markdown",
  "meta_description": "SEO meta description (150-160 chars)",
  "tags": ["array", "of", "relevant", "tags"],
  "suggested_image_description": "Description for AI image generation",
  "read_time_minutes": estimated_reading_time_number
}

Write an engaging, valuable article that serves the reader while naturally promoting Forever Forward's mission and programs where relevant.`;

  return prompt;
}

export function getCategoryGuidelines(category: string): string {
  const guidelines: Record<string, string> = {
    fatherhood: `Focus on practical fatherhood advice, work-life balance, being present, and how fathers can be positive influences. Naturally connect to The Father Forward Project course and to Making Moments events.`,

    "tech-careers": `Cover tech and skilled-trades career paths, certifications (especially CompTIA Tech+), skill development, and career change strategies for mothers, fathers, and any adult. Connect to The Father Forward Project in the Learning Network and, for younger readers, Tech Ready Youth.`,

    family: `Write about family bonding, creating memories, and strengthening relationships. Reference Making Moments events like Movies on the Menu and Family Takeovers.`,

    "it-for-nonprofits": `Address nonprofit technology challenges, cybersecurity, practical AI, modernizing systems, and IT best practices. Connect to Tech for Organizations, our nonprofit partnership for organizations that need tech help (not a paid IT service).`,

    community: `Highlight local impact, partnerships, community events, and success stories. Celebrate South LA and our community-first approach.`,

    "future-tech": `Explain AI, robots, 3D printing, rockets and satellites, future storage, and everyday tech in plain language for every age. Connect to Future Tech sessions and labs.`,

    "ai-innovation": `Explore AI applications, emerging tech, and digital innovation in accessible ways, with practical ways readers can use AI to create, not just consume. Connect to Future Tech and the Learning Network.`,
  };

  return guidelines[category] || "Write valuable content relevant to Forever Forward's mission.";
}
